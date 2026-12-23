export const SITE_NAME = 'Study Planner'

/**
 * Accounts run on Supabase. Both values are public by design: the database's
 * own rules decide who can read what (see supabase/schema.sql). Never put a
 * service_role or secret key here.
 */
export const SUPABASE_URL = 'https://mskytqphafhuvbvflcme.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_ZuXn9iUn4X3irX1YRq6GWA_HfxjnTxS'

/** Change this when the Terms or Privacy Policy change in a way that matters: account holders are asked to accept again. */
export const TERMS_VERSION = '2026-12-24'

export const LEGAL = {
  operator: 'Hamza',
  contactEmail: 'mabduallah74@gmail.com',
  jurisdiction: 'the United Arab Emirates',
  dataRegion: 'Frankfurt, Germany',
}
