// server/middleware/auth.js

const jwt = require('jsonwebtoken');

// This is our middleware function
module.exports = function(req, res, next) {
  // 1. Get token from the request header
  const token = req.header('x-auth-token');

  // 2. Check if there's no token
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied.' });
  }

  // 3. If there is a token, verify it
  try {
    // This secret should be the same one used during login
    const jwtSecret = process.env.JWT_SECRET;

    // jwt.verify will decode the token. If it's not valid, it will throw an error.
    const decoded = jwt.verify(token, jwtSecret);

    // If verification is successful, 'decoded' will contain our payload ({ user: { id: ..., role: ... } })
    // We then attach the user object from the payload to the request object
    req.user = decoded.user;
    
    // Call next() to pass control to the next middleware function or the actual route handler
    next();

  } catch (err) {
    // If jwt.verify throws an error, it means the token is not valid
    res.status(401).json({ message: 'Token is not valid.' });
  }
};