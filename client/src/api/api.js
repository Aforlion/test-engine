// client/src/api/api.js
import axios from 'axios';

// Create a new instance of axios
const api = axios.create({
  baseURL: '/api', // This will be prefixed to all request URLs
});

/* Add a response interceptor. This function will be called on every response
  that comes back from the server.
*/
api.interceptors.response.use(
  // If the response is successful (e.g., status 200), just return it
  (res) => res,

  // If the response has an error (e.g., status 401, 404, 500)
  (err) => {
    // Check if the error is a 401 Unauthorized error
    if (err.response && err.response.status === 401) {
      // This means the token is invalid or expired.
      // We will clear the token from localStorage...
      localStorage.removeItem('token');
      // ...and then force a page reload. The App will then re-mount,
      // find no token, and automatically redirect to the login page.
      window.location.reload();
      console.error('Session expired or invalid, logging out.');
    }
    // For any other errors, just pass them along
    return Promise.reject(err);
  }
);

export default api;