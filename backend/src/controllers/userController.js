const supabase = require('../config/supabase');

const registerUser = async (req, res, next) => {
  try {
    const { uid, email } = req.user;
    const { full_name, phone_number, dob, gender, blood_type } = req.body;

    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('firebase_uid', uid)
      .single();

    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: { code: 'USER_EXISTS', message: 'User is already registered.' }
      });
    }

    const { data: newUser, error } = await supabase
      .from('users')
      .insert([{
        firebase_uid: uid,
        email: email,
        full_name: full_name,
        phone_number: phone_number || null,
        dob: dob || null,
        gender: gender || null,
        blood_type: blood_type || null
      }])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({ success: true, data: newUser });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const { uid } = req.user;
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('firebase_uid', uid)
      .single();

    if (error || !user) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'User not found' }
      });
    }

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

module.exports = { registerUser, getMe };
