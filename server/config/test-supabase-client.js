// Example of properly configured Supabase client
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://xwudcgsrhtgfuackaqxr.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3dWRjZ3NyaHRnZnVhY2thcXhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4NTIyNTEsImV4cCI6MjA2NzQyODI1MX0.9WICS68eS0VPNeJGcve3ngQBdcIL3YhiUwKSrLT-njg' // Replace with your actual key

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  },
  global: {
    fetch: (...args) => {
      // Use a custom fetch with longer timeout
      const [url, options = {}] = args
      const timeout = 30000 // 30 seconds
      
      return new Promise((resolve, reject) => {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => {
          controller.abort()
          reject(new Error(`Request timeout after ${timeout}ms`))
        }, timeout)
        
        fetch(url, {
          ...options,
          signal: controller.signal
        })
          .then(response => {
            clearTimeout(timeoutId)
            resolve(response)
          })
          .catch(error => {
            clearTimeout(timeoutId)
            reject(error)
          })
      })
    }
  }
})

// Test the connection
async function testConnection() {
  try {
    console.log('Testing Supabase connection...')
    // Query a simple system table that should always exist
    const { data, error } = await supabase
      .from('_prisma_migrations')
      .select('*')
      .limit(1)
      .maybeSingle()
    
    if (error) {
      if (error.message.includes('does not exist')) {
        console.log('✅ Connection successful! (The error about a missing table is expected)')
        return true
      } else {
        console.error('❌ Error:', error.message)
        return false
      }
    } else {
      console.log('✅ Connection successful!')
      return true
    }
  } catch (err) {
    console.error('❌ Connection failed:', err.message)
    return false
  }
}

testConnection()
  .then(success => {
    if (success) {
      console.log('You can now use this client configuration in your application')
    } else {
      console.log('Please check your network settings and Supabase credentials')
    }
  })