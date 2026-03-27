const supabase = require('../config/supabase');

// Get all emergency contacts for a user
const getContacts = async (req, res, next) => {
  try {
    const { uid } = req.user; // Firebase UID from token

    // Get the internal Supabase UUID
    const { data: user } = await supabase.from('users').select('id').eq('firebase_uid', uid).single();
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    const { data: contacts, error } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('user_id', user.id);

    if (error) throw error;
    res.status(200).json({ success: true, data: contacts });
  } catch (error) {
    next(error);
  }
};

// Add a new emergency contact
const addContact = async (req, res, next) => {
  try {
    const { uid } = req.user;
    const { name, phone, email, relationship } = req.body;

    const { data: user } = await supabase.from('users').select('id').eq('firebase_uid', uid).single();
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    const { data: newContact, error } = await supabase
      .from('emergency_contacts')
      .insert([{
        user_id: user.id,
        name,
        phone: phone || null,
        email: email || null,
        relationship: relationship || null
      }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ success: true, data: newContact });
  } catch (error) {
    next(error);
  }
};

// Delete an emergency contact
const deleteContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('emergency_contacts').delete().eq('id', id);

    if (error) throw error;
    res.status(200).json({ success: true, message: 'Contact deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getContacts, addContact, deleteContact };
