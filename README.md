# File Management System - Four Pane Interface

A comprehensive file management system built with Django REST API backend and React frontend, featuring a modern four-pane interface for efficient file tracking and management.

## Features

### 🎯 Four Pane Interface

- **Details Pane**: Complete file metadata with print functionality
- **Holders Pane**: Real-time check-out/check-in tracking with user management
- **History Pane**: Complete audit trail with filtering and CSV export
- **Notifications Pane**: Real-time notifications for file actions

### 🔐 Security & Permissions

- Role-based access control (Administrators, Editors, Standard Users)
- Secure file access with authentication
- Audit logging for all user actions
- Permission checks for file operations

### 📊 Advanced Features

- Real-time notifications for file check-outs/returns
- CSV export for history data
- Responsive design for mobile and desktop
- Accessibility features (WCAG AA+ compliant)
- Print-friendly details view

## Backend Architecture

### Models

- `Record`: Main file records with metadata
- `RecordFile`: File attachments with categories
- `RecordHolder`: Track file check-outs and returns
- `Notification`: User notifications system
- `AuditLog`: Complete audit trail

### API Endpoints

#### File Management

- `GET /api/records/` - List/search records
- `GET /api/records/{upin}/` - Get record details
- `PUT /api/records/{upin}/` - Update record

#### File Tracking

- `GET /api/records/{upin}/holders/` - List current holders
- `POST /api/records/{upin}/checkout/` - Check out file
- `POST /api/records/{upin}/return/` - Return file
- `GET /api/records/{upin}/holder-history/` - Get history
- `GET /api/records/{upin}/export-history/` - Export CSV

#### Notifications

- `GET /api/notifications/` - Get user notifications
- `POST /api/notifications/{id}/read/` - Mark as read
- `POST /api/notifications/mark-all-read/` - Mark all as read

#### File Access

- `GET /api/secure-files/{id}/` - Secure file download

## Frontend Components

### ViewFile.js

Main component with four-pane layout:

- Vertical tab navigation
- Search functionality (UPIN/Owner Name)
- Responsive design
- Accessibility features

### Pane Components

- `DetailsPane`: File metadata display
- `HoldersPane`: Check-out/return management
- `HistoryPane`: Audit trail with filters
- `NotificationsPane`: Real-time notifications

## Setup Instructions

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### Frontend Setup

```bash
cd frontend
npm install
npm start
```

## Usage

### File Check-out Process

1. Search for a file by UPIN or Owner Name
2. Navigate to "Holders" pane
3. Click "Check Out Files"
4. Enter department and reason
5. Confirm check-out

### File Return Process

1. Select a checked-out file in "Holders" pane
2. Click "Return" button
3. Enter return reason
4. Confirm return

### History Export

1. Navigate to "History" pane
2. Apply filters if needed
3. Click "Export CSV" button
4. Download the CSV file

## Security Features

- JWT authentication
- Role-based permissions
- Secure file access
- Audit logging
- Input validation
- CSRF protection

## Accessibility

- WCAG AA+ compliant
- Keyboard navigation
- Screen reader support
- High contrast mode
- Reduced motion support
- Focus indicators

## Testing

Run backend tests:

```bash
cd backend
python manage.py test
```

## Admin Interface

Access Django admin at `/admin/` to manage:

- Users and groups
- File records
- Audit logs
- Notifications
- File holders

## API Documentation

All endpoints require authentication via JWT token in Authorization header:

```
Authorization: Bearer <token>
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This project is licensed under the MIT License.
