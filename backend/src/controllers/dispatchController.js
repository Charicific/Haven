const supabase = require('../config/supabase');
const emailjs = require('@emailjs/nodejs');

const dispatchEmergency = async (req, res, next) => {
  try {
    const { uid } = req.user;
    const { lat, lng, gForce, accuracy, video_url, audio_url } = req.body;

    // 1. Get user details
    const { data: user } = await supabase
      .from('users')
      .select('id, full_name, phone_number, blood_type')
      .eq('firebase_uid', uid)
      .single();

    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    // 2. Fetch all emergency contacts for this user
    const { data: contacts } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('user_id', user.id);

    if (!contacts || contacts.length === 0) {
      console.warn(`[Dispatch] User ${user.full_name} has no emergency contacts.`);
      return res.status(200).json({ success: true, message: 'No contacts to notify', dispatched: 0 });
    }

    // 3. Format the Emergency Message
    const mapsLink = `https://www.google.com/maps?q=${lat},${lng}`;
    const messageBody = `EMERGENCY ALERT: Haven Dashcam detected a severe ${gForce}G collision for ${user.full_name}. \n\nLocation: ${mapsLink} \nAccuracy: ${accuracy}m \nBlood Type: ${user.blood_type || 'Unknown'}\n\nPlease attempt to contact them immediately or dispatch local emergency services.`;

    console.log(`\n🚨 --- INITIATING DISPATCH FOR ${user.full_name} --- 🚨\n`);
    console.log(messageBody);
    console.log(`\nNotifying ${contacts.length} contacts...`);

    // 4. Send Emails via EmailJS (Node.js SDK)
    let successCount = 0;
    
    // Configure EmailJS from Environment
    const SERVICE_ID = process.env.EMAILJS_SERVICE_ID;
    const TEMPLATE_ID = process.env.EMAILJS_TEMPLATE_ID;
    const PUBLIC_KEY = process.env.EMAILJS_PUBLIC_KEY;
    const PRIVATE_KEY = process.env.EMAILJS_PRIVATE_KEY; // Required for Node.js
    
    emailjs.init({
      publicKey: PUBLIC_KEY,
      privateKey: PRIVATE_KEY,
    });

    for (const contact of contacts) {
      if (contact.email) {
        try {
          await emailjs.send(SERVICE_ID, TEMPLATE_ID, {
            to_name: contact.name,
            to_email: contact.email,
            // Variables mapped exactly from user's HTML template
            patient_name: user.full_name,
            blood_type: user.blood_type || 'Unknown',
            location_url: mapsLink,
            impact_severity: `${gForce}G`,
            timestamp: new Date().toLocaleString(),
            triage_summary: 'Automated AI Groq analysis is pending. Please assume critical trauma and dispatch immediately based on G-Force spike.',
            video_url: video_url || 'https://haven-dashboard-demo.com/pending', 
            audio_url: audio_url || 'https://haven-dashboard-demo.com/pending',
            
            // Legacy fallbacks just in case
            message: messageBody,
            g_force: gForce
          });
          console.log(`✅ Email sent to ${contact.name} (${contact.email})`);
          successCount++;
        } catch (emailErr) {
          console.error(`❌ Failed to send email to ${contact.email}:`, emailErr);
        }
      }
    }

    // 5. Log the incident in the database
    const { data: newIncident, error: incidentError } = await supabase
      .from('incidents')
      .insert([{
        user_id: user.id,
        lat,
        lng,
        accuracy,
        accelerometer_peak: gForce,
        status: 'dispatched'
      }]).select('*').single();

    if (incidentError) {
       console.error('[Dispatch] Failed to log incident:', incidentError);
    } else if (newIncident && (video_url || audio_url)) {
       // Insert into incident_media
       const { error: mediaError } = await supabase
         .from('incident_media')
         .insert([{
           incident_id: newIncident.id,
           video_url: req.body.raw_video_url || video_url, // Full size stored if available
           audio_url: req.body.raw_audio_url || audio_url,
           tiny_video_url: video_url,
           tiny_audio_url: audio_url
         }]);
       if (mediaError) console.error('[Dispatch] Failed to log incident media:', mediaError);
    }

    res.status(200).json({ 
      success: true, 
      message: 'Emergency Dispatch Complete', 
      dispatched: successCount 
    });

  } catch (error) {
    console.error('[Dispatch Error]', error);
    next(error);
  }
};

module.exports = { dispatchEmergency };
