from rest_framework import permissions

def _role(user):
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return 'ADMIN'
    try:
        return user.userprofile.role
    except AttributeError:
        return None


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Backward-compatible class name. Behavior now: ADMIN only.
    """
    def has_permission(self, request, view):
        return _role(request.user) == 'ADMIN'

class IsStaffOrHigher(permissions.BasePermission):
    """
    STAFF + ADMIN access.
    """
    def has_permission(self, request, view):
        return _role(request.user) in ['ADMIN', 'STAFF']

class IsAuditorOrHigher(permissions.BasePermission):
    """
    ADMIN: full access
    STAFF: no DELETE
    AUDITOR: read-only
    """
    def has_permission(self, request, view):
        role = _role(request.user)
        if role == 'ADMIN':
            return True
        if role == 'STAFF':
            return request.method != 'DELETE'
        if role == 'AUDITOR':
            return request.method in permissions.SAFE_METHODS
        return False


class IsAdminOrAuditorReadOnly(permissions.BasePermission):
    """
    ADMIN full; AUDITOR read-only; STAFF denied.
    """
    def has_permission(self, request, view):
        role = _role(request.user)
        if role == 'ADMIN':
            return True
        if role == 'AUDITOR':
            return request.method in permissions.SAFE_METHODS
        return False


class IsAdminStaffOrAuditorReadOnly(permissions.BasePermission):
    """
    ADMIN full; STAFF create/read/update but no delete; AUDITOR read-only.
    """
    def has_permission(self, request, view):
        role = _role(request.user)
        if role == 'ADMIN':
            return True
        if role == 'STAFF':
            return request.method != 'DELETE'
        if role == 'AUDITOR':
            return request.method in permissions.SAFE_METHODS
        return False


class IsAdminOrStaffCreateReadOnly(permissions.BasePermission):
    """
    ADMIN full; STAFF only SAFE + POST; AUDITOR read-only.
    """
    def has_permission(self, request, view):
        role = _role(request.user)
        if role == 'ADMIN':
            return True
        if role == 'STAFF':
            return request.method in permissions.SAFE_METHODS or request.method == 'POST'
        if role == 'AUDITOR':
            return request.method in permissions.SAFE_METHODS
        return False
