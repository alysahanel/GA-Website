// Role-based access control middleware

const checkRole = (allowedRoles) => {
  return (req, res, next) => {
    try {
      const userRole = req.user.role;

      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Insufficient permissions.'
        });
      }

      next();
    } catch (error) {
      console.error('Error in role middleware:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  };
};

// Specific role checkers
const adminOnly = checkRole(['admin']);
const adminAndCS = checkRole(['admin', 'cs']);
const allRoles = checkRole(['admin', 'cs', 'user']);

// Feature-based permissions
const canManageAccounts = checkRole(['admin']);
const canAccessCalendar = checkRole(['admin']);
const canManageStock = checkRole(['admin', 'cs']);
const canApproveRequests = checkRole(['admin']);
const canDeliverItems = checkRole(['cs']);
const canCreateRequests = checkRole(['user']);

module.exports = {
  checkRole,
  adminOnly,
  adminAndCS,
  allRoles,
  canManageAccounts,
  canAccessCalendar,
  canManageStock,
  canApproveRequests,
  canDeliverItems,
  canCreateRequests
};