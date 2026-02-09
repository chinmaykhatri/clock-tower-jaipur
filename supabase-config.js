/* ==========================================
   Supabase Configuration
   Clock Tower Jaipur | Bar & Kitchen
   ========================================== */

// ⚠️ IMPORTANT: Replace these with your actual Supabase credentials
// Get these from: https://supabase.com → Your Project → Settings → API

const SUPABASE_URL = 'YOUR_SUPABASE_URL';  // e.g., 'https://xxxx.supabase.co'
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';  // Public anon key

// EmailJS Configuration
// Get these from: https://emailjs.com → Account → API Keys
const EMAILJS_SERVICE_ID = 'YOUR_SERVICE_ID';
const EMAILJS_TEMPLATE_ID = 'YOUR_TEMPLATE_ID';
const EMAILJS_PUBLIC_KEY = 'YOUR_PUBLIC_KEY';

// Owner email for notifications
const OWNER_EMAIL = 'owner@clocktowerjaipur.com';
const OWNER_PHONE = '+917303593339';

// Admin password (change this!)
const ADMIN_PASSWORD = 'clocktower2024';

// Initialize Supabase Client
let supabase = null;

function initSupabase() {
    if (typeof window !== 'undefined' && window.supabase) {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        return supabase;
    }
    return null;
}

// ==========================================
// Reservation Functions
// ==========================================

async function saveReservation(data) {
    if (!supabase) {
        console.error('Supabase not initialized');
        return { error: 'Database not connected' };
    }

    const reservation = {
        name: data.name,
        phone: data.phone,
        date: data.date,
        time: data.time,
        guests: data.guests,
        seating: data.seating || 'No preference',
        message: data.message || '',
        status: 'pending',
        created_at: new Date().toISOString()
    };

    const { data: result, error } = await supabase
        .from('reservations')
        .insert([reservation])
        .select();

    if (error) {
        console.error('Error saving reservation:', error);
        return { error: error.message };
    }

    return { data: result[0] };
}

async function getReservations(filters = {}) {
    if (!supabase) {
        console.error('Supabase not initialized');
        return { error: 'Database not connected' };
    }

    let query = supabase
        .from('reservations')
        .select('*')
        .order('created_at', { ascending: false });

    if (filters.status) {
        query = query.eq('status', filters.status);
    }

    if (filters.date) {
        query = query.eq('date', filters.date);
    }

    const { data, error } = await query;

    if (error) {
        console.error('Error fetching reservations:', error);
        return { error: error.message };
    }

    return { data };
}

async function updateReservationStatus(id, status) {
    if (!supabase) {
        console.error('Supabase not initialized');
        return { error: 'Database not connected' };
    }

    const { data, error } = await supabase
        .from('reservations')
        .update({ status })
        .eq('id', id)
        .select();

    if (error) {
        console.error('Error updating reservation:', error);
        return { error: error.message };
    }

    return { data: data[0] };
}

async function deleteReservation(id) {
    if (!supabase) {
        console.error('Supabase not initialized');
        return { error: 'Database not connected' };
    }

    const { error } = await supabase
        .from('reservations')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Error deleting reservation:', error);
        return { error: error.message };
    }

    return { success: true };
}

// ==========================================
// Email Notification Functions
// ==========================================

async function sendOwnerNotification(reservation) {
    if (!window.emailjs) {
        console.error('EmailJS not loaded');
        return { error: 'Email service not available' };
    }

    const templateParams = {
        to_email: OWNER_EMAIL,
        from_name: reservation.name,
        phone: reservation.phone,
        date: reservation.date,
        time: reservation.time,
        guests: reservation.guests,
        seating: reservation.seating,
        message: reservation.message || 'None',
        reply_to: OWNER_EMAIL
    };

    try {
        await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams, EMAILJS_PUBLIC_KEY);
        return { success: true };
    } catch (error) {
        console.error('Error sending email:', error);
        return { error: error.message };
    }
}

// ==========================================
// Supabase Table Setup SQL
// ==========================================
/*
Run this SQL in your Supabase SQL Editor to create the reservations table:

CREATE TABLE reservations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  date DATE NOT NULL,
  time TIME NOT NULL,
  guests TEXT NOT NULL,
  seating TEXT DEFAULT 'No preference',
  message TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;

-- Allow public to insert (for website form)
CREATE POLICY "Allow public insert" ON reservations
  FOR INSERT TO anon
  WITH CHECK (true);

-- Allow public to read (for admin panel - you may want to restrict this)
CREATE POLICY "Allow public read" ON reservations
  FOR SELECT TO anon
  USING (true);

-- Allow public to update (for admin panel)
CREATE POLICY "Allow public update" ON reservations
  FOR UPDATE TO anon
  USING (true);

-- Allow public to delete (for admin panel)
CREATE POLICY "Allow public delete" ON reservations
  FOR DELETE TO anon
  USING (true);

*/

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initSupabase,
        saveReservation,
        getReservations,
        updateReservationStatus,
        deleteReservation,
        sendOwnerNotification,
        ADMIN_PASSWORD
    };
}
