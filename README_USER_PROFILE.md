# User Profile Implementation

## Overview

This document describes the implementation of a user profile system for the government file management application. The system allows users to manage their display information while maintaining audit integrity by keeping usernames immutable.

## Core Requirements Met

✅ **Profile Picture**: Users can upload and update profile pictures (JPG, PNG, GIF up to 5MB)  
✅ **Display Name**: Users can set and update their "First Name" and "Last Name"  
✅ **Immutable Username**: Login username is displayed as read-only  
✅ **No Password Change**: No password modification options on profile page  
✅ **Audit Integrity**: Changes don't interfere with AuditLog tracking

## Backend Implementation (Django)

### 1. UserProfile Model (`backend/accounts/models.py`)

```python
class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    profile_picture = models.ImageField(upload_to='profile_pictures/', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def display_name(self):
        """Returns the user's display name (first_name + last_name)"""
        if self.user.first_name and self.user.last_name:
            return f"{self.user.first_name} {self.user.last_name}"
        elif self.user.first_name:
            return self.user.first_name
        elif self.user.last_name:
            return self.user.last_name
        else:
            return self.user.username
```

### 2. API Endpoints

- `GET /api/accounts/profile/` - Get current user's profile
- `PUT /api/accounts/profile/` - Update profile (display name + picture)
- `POST /api/accounts/profile/picture/` - Update only profile picture
- `DELETE /api/accounts/profile/picture/` - Remove profile picture

### 3. Audit Logging

New audit actions added to `AuditLog` model:

- `PROFILE_UPDATED` - When user updates their profile
- `PROFILE_PICTURE_UPDATED` - When user updates profile picture
- `PROFILE_PICTURE_REMOVED` - When user removes profile picture

## Frontend Implementation (React)

### 1. UserProfile Component (`frontend/src/Components/UserProfile/UserProfile.js`)

Features:

- **Profile Picture Management**: Upload, preview, and remove profile pictures
- **Display Name Editing**: Edit first and last names
- **Read-only Information**: Username, email, and user groups displayed but not editable
- **Real-time Preview**: Shows how display name will appear
- **Form Validation**: File type and size validation
- **Responsive Design**: Works on desktop and mobile devices

### 2. Navigation Integration

- Added "Profile" link to both standard and admin layouts
- Route: `/profile` accessible to all authenticated users

## Security Features

1. **File Validation**: Only JPG, PNG, GIF files up to 5MB allowed
2. **Authentication Required**: All profile endpoints require valid JWT token
3. **User Isolation**: Users can only access/modify their own profile
4. **Audit Trail**: All profile changes are logged with immutable username
5. **XSS Protection**: File uploads are validated and sanitized

## Usage Instructions

### For Users

1. **Access Profile**: Click "Profile" in the navigation menu
2. **Edit Profile**: Click "Edit Profile" button
3. **Update Display Name**: Modify first and last name fields
4. **Upload Picture**: Click camera icon or "Change Picture" button
5. **Save Changes**: Click "Save Changes" to apply updates
6. **Remove Picture**: Click "Remove" button to delete profile picture

### For Administrators

1. **View All Profiles**: Access via Django admin at `/admin/`
2. **Monitor Changes**: Check audit logs for profile-related activities
3. **Manage Users**: Use existing user management interface

## Database Migration

The implementation includes a migration for the new UserProfile model:

```bash
cd backend
python manage.py makemigrations accounts
python manage.py migrate
```

## API Examples

### Get User Profile

```http
GET /api/accounts/profile/
Authorization: Bearer <token>
```

Response:

```json
{
  "id": 1,
  "username": "john_doe",
  "email": "john@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "display_name": "John Doe",
  "profile_picture": "/media/profile_pictures/john_doe.jpg",
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T12:00:00Z"
}
```

### Update Profile

```http
PUT /api/accounts/profile/
Authorization: Bearer <token>
Content-Type: multipart/form-data

first_name: John
last_name: Doe
profile_picture: [file]
```

## Troubleshooting

### Common Issues

1. **Profile Picture Not Uploading**

   - Check file size (must be < 5MB)
   - Verify file type (JPG, PNG, GIF only)
   - Ensure proper authentication

2. **Profile Not Loading**

   - Verify JWT token is valid
   - Check network connectivity
   - Review browser console for errors

3. **Changes Not Saving**
   - Check form validation errors
   - Verify all required fields are filled
   - Ensure proper permissions

## Support

For technical support or questions about the user profile implementation, please refer to the development team or create an issue in the project repository.
