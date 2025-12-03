# File Management and Routing System

## Overview

This comprehensive file management and routing system implements a 7-point specification for government file management with department-based workflows, editor assignments, and comprehensive audit tracking.

## System Architecture

### Backend (Django)

- **Models**: Department, DepartmentMembership, enhanced Record model with status tracking
- **Views**: Workflow action views, department management, dashboard metrics
- **Serializers**: Enhanced with detailed audit logging for field changes
- **Management Commands**: Automated overdue file checking

### Frontend (React)

- **Components**: Department management, file dispatch, editor queue, workflow dashboard
- **Services**: API services for workflow operations and department management
- **Navigation**: Role-based access control with dynamic menu items

## Core Features

### 1. Department Privileges & Assignment

- **Department Model**: Organizational units for file routing
- **DepartmentMembership**: Links users to departments with role-based access
- **Admin Interface**: Full CRUD operations for departments and member management

### 2. Edit Notifications & Dashboard Metrics

- **Real-time Notifications**: Automatic notifications for file assignments and status changes
- **Dashboard Metrics**: Daily edit counts, completion rates, department performance
- **Overdue Alerts**: Automated detection and notification of overdue files

### 3. File-Room→Department File Routing

- **File Dispatch**: File room operators can dispatch files to departments and editors
- **Batch Operations**: Select multiple files for simultaneous dispatch
- **Status Tracking**: Real-time status updates throughout the workflow

### 4. Editor Check-Out / Check-In & Handoffs

- **File Acceptance**: Editors can accept assigned files
- **File Reassignment**: Editors can reassign files to other department members
- **File Returns**: Editors can return files to the file room
- **Arrival Confirmation**: File room operators confirm file returns

### 5. Comprehensive Audit History

- **Detailed Logging**: Every field change is logged with before/after values
- **Workflow Actions**: All workflow actions (dispatch, accept, reassign, return) are tracked
- **User Attribution**: All actions are attributed to specific users
- **Timestamp Tracking**: Precise timing of all operations

### 6. Dynamic Department & User Management

- **Department CRUD**: Create, read, update, delete departments
- **Member Management**: Add/remove users from departments
- **Role-based Access**: Different permissions for different user groups
- **Real-time Updates**: Changes reflect immediately in the system

### 7. Overdue File Alerts & Dashboard

- **Automated Detection**: Files overdue beyond 48 hours are flagged
- **Dashboard Overview**: Visual representation of system status
- **Department Performance**: Track completion rates and efficiency
- **Alert System**: Notifications for administrators and file room operators

## User Roles & Permissions

### File Room Operators

- **Access**: File dispatch interface
- **Actions**:
  - View files in file room
  - Dispatch files to departments and editors
  - Confirm file arrivals
  - View workflow dashboard

### Editors

- **Access**: Editor queue interface
- **Actions**:
  - View assigned files
  - Accept/reject file assignments
  - Reassign files to other editors
  - Return files to file room
  - View personal performance metrics

### Administrators

- **Access**: Full admin panel + workflow features
- **Actions**:
  - All editor and file room operator permissions
  - Department management
  - User management
  - Audit log access
  - System-wide dashboard metrics

### Superusers

- **Access**: Complete system access
- **Actions**: All administrator permissions plus system configuration

## File Status Workflow

```
IN_FILE_ROOM → DISPATCHED → WITH_EDITOR → PENDING_RETURN → IN_FILE_ROOM
     ↑                                                           ↓
     └─────────────── CONFIRMED_ARRIVAL ←────────────────────────┘
```

### Status Descriptions

- **IN_FILE_ROOM**: File is available for dispatch
- **DISPATCHED**: File has been assigned to department/editor
- **WITH_EDITOR**: Editor has accepted the file
- **PENDING_RETURN**: Editor has marked file for return
- **CONFIRMED_ARRIVAL**: File room has confirmed return

## API Endpoints

### Department Management

- `GET /api/departments/` - List all departments
- `POST /api/departments/` - Create new department
- `PUT /api/departments/{id}/` - Update department
- `DELETE /api/departments/{id}/` - Delete department
- `GET /api/departments/{id}/members/` - Get department members
- `POST /api/departments/{id}/members/` - Add member to department
- `DELETE /api/departments/{id}/members/{user_id}/` - Remove member

### Workflow Actions

- `POST /api/records/dispatch/` - Dispatch files to department/editor
- `POST /api/records/{id}/accept/` - Accept file assignment
- `POST /api/records/{id}/reassign/` - Reassign file to different editor
- `POST /api/records/{id}/return/` - Return file to file room
- `POST /api/records/{id}/confirm-arrival/` - Confirm file arrival

### Dashboard & Metrics

- `GET /api/dashboard/daily-edits/` - Get daily edit statistics
- `GET /api/dashboard/overdue-files/` - Get list of overdue files
- `GET /api/records/?status={status}` - Get files by status
- `GET /api/records/?current_editor=me` - Get files assigned to current user

## Frontend Components

### DepartmentAdminPage

- **Purpose**: Admin interface for department management
- **Features**:
  - Create/edit/delete departments
  - Manage department members
  - View member counts
  - Real-time updates

### FileDispatchPage

- **Purpose**: File room operator interface
- **Features**:
  - View files available for dispatch
  - Select destination department and editor
  - Batch dispatch operations
  - Status tracking

### EditorQueuePage

- **Purpose**: Editor interface for managing assigned files
- **Features**:
  - View assigned files with status
  - Accept/reject assignments
  - Reassign files to colleagues
  - Return files to file room
  - Overdue file indicators

### WorkflowDashboard

- **Purpose**: System-wide overview and metrics
- **Features**:
  - Daily edit counts
  - Overdue file alerts
  - Department performance metrics
  - Completion rates
  - Real-time updates

## Database Schema

### New Models

#### Department

```python
class Department(models.Model):
    name = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

#### DepartmentMembership

```python
class DepartmentMembership(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    department = models.ForeignKey(Department, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
```

#### Enhanced Record Model

```python
class Record(models.Model):
    # Existing fields...
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='IN_FILE_ROOM')
    current_department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True)
    current_editor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    dispatched_at = models.DateTimeField(null=True, blank=True)
```

## Management Commands

### check_overdue.py

- **Purpose**: Automated overdue file detection
- **Schedule**: Run daily via cron job
- **Actions**:
  - Find files overdue beyond 48 hours
  - Create notifications for administrators
  - Update file status indicators

## Installation & Setup

### Backend Setup

1. Run migrations:

   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

2. Create superuser:

   ```bash
   python manage.py createsuperuser
   ```

3. Set up cron job for overdue checking:
   ```bash
   # Add to crontab
   0 9 * * * /path/to/python /path/to/manage.py check_overdue
   ```

### Frontend Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start development server:
   ```bash
   npm start
   ```

## Configuration

### User Groups

Create the following user groups in Django admin:

- **File Room Operators**: Can dispatch files and confirm arrivals
- **Editors**: Can accept, edit, and return files
- **Administrators**: Full system access including user management
- **Viewers**: Read-only access to admin panel

### Department Setup

1. Create departments in the admin interface
2. Assign users to appropriate departments
3. Configure workflow permissions

## Security Features

- **Role-based Access Control**: Different interfaces for different user types
- **Audit Logging**: Complete trail of all system actions
- **Input Validation**: Server-side validation of all operations
- **CSRF Protection**: Built-in Django CSRF protection
- **Session Management**: Secure session handling with inactivity timeouts

## Performance Considerations

- **Database Indexing**: Optimized queries for large file sets
- **Caching**: Implemented for frequently accessed data
- **Pagination**: Large result sets are paginated
- **Async Operations**: Background tasks for notifications and updates

## Monitoring & Maintenance

### Regular Tasks

- Monitor overdue file reports
- Review audit logs for unusual activity
- Check department performance metrics
- Update user permissions as needed

### Troubleshooting

- Check Django logs for backend errors
- Monitor browser console for frontend issues
- Verify database connectivity
- Test workflow operations regularly

## Future Enhancements

- **Email Notifications**: Automated email alerts for workflow events
- **Mobile Interface**: Responsive design for mobile devices
- **Advanced Analytics**: Detailed performance analytics
- **Integration APIs**: External system integrations
- **Bulk Operations**: Enhanced batch processing capabilities

## Support

For technical support or questions about the workflow system, please refer to the system documentation or contact the development team.
