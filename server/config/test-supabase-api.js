const { createClient } = require('@supabase/supabase-js');

// Correct values for your project
const supabaseUrl = 'https://xwudcgsrhtgfuackaqxr.supabase.co';
// Replace this with your full anon key
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3dWRjZ3NyaHRnZnVhY2thcXhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4NTIyNTEsImV4cCI6MjA2NzQyODI1MX0.9WICS68eS0VPNeJGcve3ngQBdcIL3YhiUwKSrLT-njg';

const supabase = createClient(supabaseUrl, supabaseKey);

// List all tables
async function listTables() {
  console.log(`Connecting to ${supabaseUrl}`);
  
  try {
    // Use raw SQL query instead of the from() method
    const { data, error } = await supabase
      .rpc('get_public_tables')
      .select('*');
    
    if (error) {
      console.error('Error with RPC method:', error);
      
      // Try direct SQL query
      const { data: tables, error: sqlError } = await supabase
        .from('pg_tables')
        .select('schemaname, tablename')
        .eq('schemaname', 'public');
      
      if (sqlError) {
        console.error('Error with pg_tables query:', sqlError);
        
        // Last resort: use raw SQL
        const { data: rawData, error: rawError } = await supabase
          .sql(`
            SELECT table_schema, table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
          `);
        
        if (rawError) {
          console.error('Error with raw SQL:', rawError);
        } else {
          console.log('Tables found with raw SQL:', rawData);
        }
      } else {
        console.log('Tables found:', tables);
      }
    } else {
      console.log('Tables found with RPC:', data);
    }
  } catch (err) {
    console.error('Connection error:', err);
  }
}

listTables();