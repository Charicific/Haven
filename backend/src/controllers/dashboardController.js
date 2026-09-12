const supabase = require('../config/supabase');
const admin = require('../config/firebase');
const emailjs = require('@emailjs/nodejs');

// =============================================
// HOSPITAL: Get incident feed for this hospital
// =============================================
const getHospitalFeed = async (req, res, next) => {
  try {
    const { uid } = req.user;

    // Get the hospital record for this Firebase user
    const { data: user } = await supabase
      .from('users')
      .select('id, role')
      .eq('firebase_uid', uid)
      .single();

    if (!user || user.role !== 'hospital') {
      return res.status(403).json({ success: false, error: 'Hospital access only' });
    }

    const { data: hospital } = await supabase
      .from('hospitals')
      .select('id, lat, lng')
      .eq('user_id', user.id)
      .single();

    if (!hospital) {
      return res.status(404).json({ success: false, error: 'Hospital profile not found' });
    }

    const { status } = req.query;
    let query = supabase
      .from('incidents')
      .select(`
        id, lat, lng, accuracy, accelerometer_peak, status, created_at,
        users!inner(id, full_name, blood_type, phone_number),
        incident_media(video_url, audio_url, tiny_video_url, tiny_audio_url)
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    if (status) query = query.eq('status', status);

    const { data: incidents, error } = await query;
    if (error) throw error;

    // Calculate distance from hospital (in km) — Haversine formula
    const withDistance = (incidents || []).map(incident => {
      const R = 6371;
      const dLat = ((incident.lat - hospital.lat) * Math.PI) / 180;
      const dLng = ((incident.lng - hospital.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((hospital.lat * Math.PI) / 180) *
          Math.cos((incident.lat * Math.PI) / 180) *
          Math.sin(dLng / 2) ** 2;
      const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return { ...incident, distance_km: parseFloat(distance.toFixed(2)) };
    });

    // Sort nearest first
    withDistance.sort((a, b) => a.distance_km - b.distance_km);

    res.status(200).json({ success: true, data: withDistance });
  } catch (error) {
    next(error);
  }
};

// =============================================
// HOSPITAL: Get single incident detail
// =============================================
const getIncidentDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data: incident, error } = await supabase
      .from('incidents')
      .select(`
        id, lat, lng, accuracy, accelerometer_peak, status, created_at,
        users!inner(id, full_name, blood_type, phone_number, dob, gender),
        incident_media(video_url, audio_url, tiny_video_url, tiny_audio_url)
      `)
      .eq('id', id)
      .single();

    if (error || !incident) {
      return res.status(404).json({ success: false, error: 'Incident not found' });
    }

    res.status(200).json({ success: true, data: incident });
  } catch (error) {
    next(error);
  }
};

// =============================================
// HOSPITAL: Update incident status (accept/reject/dispatch)
// =============================================
const updateIncidentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason, dispatchDetails } = req.body;

    const validStatuses = ['accepted', 'rejected', 'dispatched'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status value' });
    }

    const updatePayload = { status };
    if (reason) updatePayload.rejection_reason = reason;
    if (dispatchDetails) updatePayload.dispatch_details = dispatchDetails;

    const { data, error } = await supabase
      .from('incidents')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// =============================================
// HOSPITAL: Register new hospital application
// =============================================
const registerHospital = async (req, res, next) => {
  try {
    const { name, lat, lng, address, state, district, pincode, license_number, admin_name, phone, email } = req.body;

    // Check if email already exists
    const { data: existing } = await supabase
      .from('hospitals')
      .select('id')
      .eq('contact_email', email)
      .single();

    if (existing) {
      return res.status(409).json({ success: false, error: 'A hospital with this email is already registered.' });
    }

    const { data: hospital, error } = await supabase
      .from('hospitals')
      .insert([{
        name,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        address,
        state,
        district,
        pincode,
        license_number,
        admin_name,
        contact_phone: phone,
        contact_email: email,
        status: 'pending'
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      success: true,
      message: 'Hospital application submitted. Awaiting admin approval.',
      data: hospital
    });
  } catch (error) {
    next(error);
  }
};

// =============================================
// ADMIN: Get all pending hospital applications
// =============================================
const getHospitalQueue = async (req, res, next) => {
  try {
    const { status = 'pending' } = req.query;
    const { data, error } = await supabase
      .from('hospitals')
      .select('*')
      .eq('status', status)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.status(200).json({ success: true, data: data || [] });
  } catch (error) {
    next(error);
  }
};

// =============================================
// ADMIN: Approve hospital → create Firebase user → email credentials
// =============================================
const approveHospital = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data: hospital, error: fetchError } = await supabase
      .from('hospitals')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !hospital) {
      return res.status(404).json({ success: false, error: 'Hospital not found' });
    }

    // 1. Generate a random temporary password
    const tempPassword = Math.random().toString(36).slice(-10) + 'H@1';

    // 2. Create Firebase Auth account for the hospital
    let firebaseUser;
    try {
      firebaseUser = await admin.auth().createUser({
        email: hospital.contact_email,
        password: tempPassword,
        displayName: hospital.name,
      });
    } catch (firebaseErr) {
      if (firebaseErr.code === 'auth/email-already-exists') {
        firebaseUser = await admin.auth().getUserByEmail(hospital.contact_email);
        await admin.auth().updateUser(firebaseUser.uid, { password: tempPassword });
      } else {
        throw firebaseErr;
      }
    }

    // 3. Create a user record in Supabase with role = 'hospital'
    const { data: userRecord } = await supabase
      .from('users')
      .insert([{
        firebase_uid: firebaseUser.uid,
        email: hospital.contact_email,
        full_name: hospital.admin_name,
        role: 'hospital'
      }])
      .select()
      .single();

    // 4. Link the hospital to the new user
    const { error: updateError } = await supabase
      .from('hospitals')
      .update({
        status: 'approved',
        user_id: userRecord?.id || null
      })
      .eq('id', id);

    if (updateError) throw updateError;

    // 5. Send credentials via EmailJS
    const SERVICE_ID = process.env.EMAILJS_SERVICE_ID;
    const TEMPLATE_ID = process.env.EMAILJS_HOSPITAL_REGISTRATION_TEMPLATE_ID;
    const PUBLIC_KEY = process.env.EMAILJS_PUBLIC_KEY;
    const PRIVATE_KEY = process.env.EMAILJS_PRIVATE_KEY;

    if (SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY) {
      emailjs.init({ publicKey: PUBLIC_KEY, privateKey: PRIVATE_KEY });
      try {
        await emailjs.send(SERVICE_ID, TEMPLATE_ID, {
          hospital_name: hospital.name,
          admin_name: hospital.admin_name,
          to_email: hospital.contact_email,
          login_email: hospital.contact_email,
          temp_password: tempPassword,
          dashboard_url: `http://${process.env.DASHBOARD_DOMAIN || 'localhost:5173'}/login`,
        });
        console.log(`[Admin] Credentials emailed to ${hospital.contact_email}`);
      } catch (emailErr) {
        console.error('[Admin] EmailJS failed:', emailErr);
      }
    }

    res.status(200).json({
      success: true,
      message: `Hospital approved. Login credentials sent to ${hospital.contact_email}.`,
    });
  } catch (error) {
    next(error);
  }
};

// =============================================
// ADMIN: Reject hospital application
// =============================================
const rejectHospital = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const { error } = await supabase
      .from('hospitals')
      .update({ status: 'rejected', rejection_reason: reason || 'Not specified' })
      .eq('id', id);

    if (error) throw error;

    res.status(200).json({ success: true, message: 'Hospital application rejected.' });
  } catch (error) {
    next(error);
  }
};

// =============================================
// ADMIN: System stats
// =============================================
const getAdminStats = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [incidentsToday, activeIncidents, hospitals, users] = await Promise.all([
      supabase.from('incidents').select('id', { count: 'exact' }).gte('created_at', today.toISOString()),
      supabase.from('incidents').select('id', { count: 'exact' }).in('status', ['dispatched', 'accepted']),
      supabase.from('hospitals').select('id', { count: 'exact' }).eq('status', 'approved'),
      supabase.from('users').select('id', { count: 'exact' }).eq('role', 'user'),
    ]);

    res.status(200).json({
      success: true,
      data: {
        incidents_today: incidentsToday.count || 0,
        active_incidents: activeIncidents.count || 0,
        hospitals_registered: hospitals.count || 0,
        users_registered: users.count || 0,
      }
    });
  } catch (error) {
    next(error);
  }
};

// =============================================
// ADMIN: Search users
// =============================================
const searchUsers = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email, phone_number, role, created_at')
      .ilike('full_name', `%${search}%`)
      .eq('role', 'user')
      .limit(50);

    if (error) throw error;
    res.status(200).json({ success: true, data: data || [] });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getHospitalFeed,
  getIncidentDetail,
  updateIncidentStatus,
  registerHospital,
  getHospitalQueue,
  approveHospital,
  rejectHospital,
  getAdminStats,
  searchUsers,
};
