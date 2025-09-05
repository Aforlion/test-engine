// server/middleware/roleAuth.js

const roleAuth = (allowedRoles) => {
  // This is the actual middleware function
  return (req, res, next) => {
    // We assume the 'auth' middleware has already run and attached the user to the request
    const user = req.user;

    if (!user || !allowedRoles.includes(user.role)) {
      // 403 Forbidden is the appropriate status code for a user who is logged in
      // but does not have the necessary permissions for a specific action.
      return res.status(403).json({ message: 'Forbidden: You do not have the required permissions.' });
    }

    // If the user's role is in the allowed list, proceed to the route handler
    next();
  };
};

module.exports = roleAuth;