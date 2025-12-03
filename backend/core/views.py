#OverdueFilesView
from datetime import timedelta
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.decorators import api_view, parser_classes, permission_classes
from django.db.models import Count, Q # Import Q for complex queries
from rest_framework.generics import ListAPIView
from rest_framework import generics
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated, IsAdminUser, BasePermission
from rest_framework.decorators import action
from django.http import FileResponse, HttpResponseForbidden, HttpResponse
from django.views.decorators.http import require_http_methods
from django.contrib.auth.decorators import login_required
import os
import json
from PIL import Image
import io
import mimetypes
from django.core.files.uploadedfile import InMemoryUploadedFile
from django.conf import settings
from django.db import transaction
from rest_framework.exceptions import ValidationError
import calendar
from datetime import datetime

from .models import Record, RecordFile, AuditLog, RecordHolder, Notification, Department, DepartmentMembership
from .serializers import (
    RecordSerializer, RecordFileSerializer, AuditLogSerializer, 
    RecordHolderSerializer, NotificationSerializer, DepartmentSerializer, 
    DepartmentMembershipSerializer
)

# Assuming log_audit is defined somewhere accessible, e.g., in core.views
# For simplicity, I'll include a placeholder log_audit here,
# but ensure you use your actual log_audit function.
# If your log_audit is in a separate file (e.g., core/utils.py), import it:
# from core.utils import log_audit

def log_audit(request, action, details="", username=None, role=None):
    """
    Logs an audit event. This is a crucial function for tracking user actions.
    Ensures that the log entry is created with necessary details.
    """
    user_str = username or (str(request.user) if request.user.is_authenticated else "Anonymous")
    
    # Determine the role if not explicitly provided
    if role is None and request.user.is_authenticated:
        role = request.user.groups.first().name if request.user.groups.exists() else "User"
    elif role is None: # For cases like anonymous actions
        role = "System"

    AuditLog.objects.create(
        user=user_str,
        action=action,
        details=details,
        ip_address=request.META.get("REMOTE_ADDR"),
        role=role
    )

# Constants for file validation
ALLOWED_EXTENSIONS = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB
IMAGE_MAX_SIZE = (1920, 1080)  # Max image dimensions

def validate_file(file):
    """
    Validates file type and size
    Returns (is_valid, error_message)
    """
    if file.size > MAX_FILE_SIZE:
        return False, f"File size cannot exceed {MAX_FILE_SIZE/1024/1024}MB"
    
    # Get file extension and check if it's allowed
    file_name = file.name.lower()
    file_ext = os.path.splitext(file_name)[1]
    
    if file_ext not in ALLOWED_EXTENSIONS:
        return False, f"File type {file_ext} is not allowed"
    
    # Check if mime type matches extension
    content_type = file.content_type
    if content_type not in ALLOWED_EXTENSIONS.values():
        return False, f"Invalid file type {content_type}"
    
    return True, None

def compress_image(image_file):
    """
    Compresses an image file while maintaining aspect ratio
    """
    try:
        img = Image.open(image_file)
        
        # Convert to RGB if necessary
        if img.mode in ('RGBA', 'P'):
            img = img.convert('RGB')
        
        # Calculate new dimensions while maintaining aspect ratio
        ratio = min(IMAGE_MAX_SIZE[0]/img.width, IMAGE_MAX_SIZE[1]/img.height)
        new_size = (int(img.width * ratio), int(img.height * ratio))
        
        if ratio < 1:  # Only resize if image is larger than max size
            img = img.resize(new_size, Image.Resampling.LANCZOS)
        
        # Save to buffer
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG', quality=85, optimize=True)
        buffer.seek(0)
        
        # Create new file
        return InMemoryUploadedFile(
            buffer,
            'ImageField',
            f"{os.path.splitext(image_file.name)[0]}.jpg",
            'image/jpeg',
            buffer.getbuffer().nbytes,
            None
        )
    except Exception as e:
        print(f"Error compressing image: {str(e)}")
        return image_file

# Create or List Records
class RecordListCreateView(APIView):
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        records = Record.objects.all().order_by('-id')
        serializer = RecordSerializer(records, many=True)
        return Response(serializer.data)

    def post(self, request):
        print("\n=== Starting Record Creation ===")
        print("Request Files:", request.FILES)
        print("Request Data:", request.data)
        print("Request Data Keys:", list(request.data.keys()))

        files = request.FILES.getlist('files')
        names = request.data.getlist('names[]')
        categories = request.data.getlist('categories[]')

        print(f"Number of files: {len(files)}")
        print(f"File names: {names}")
        print(f"Categories: {categories}")

        # Extract record data (excluding file-related fields)
        record_data = {}
        for key in request.data:
            if key not in ['files', 'names[]', 'categories[]']:
                record_data[key] = request.data[key]

        print("Record data:", record_data)
        print("Record data keys:", list(record_data.keys()))

        try:
            # Validate and create record
            serializer = RecordSerializer(data=record_data)
            if not serializer.is_valid():
                print("Record validation errors:", serializer.errors)
                print("Invalid fields:", list(serializer.errors.keys()))
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

            with transaction.atomic():
                # Save the record
                record = serializer.save()
                print(f"Created record with UPIN: {record.UPIN}")

                # Process files
                for idx, file in enumerate(files):
                    if idx >= len(names) or idx >= len(categories):
                        print(f"Skipping file {idx} - missing name or category")
                        continue

                    name = names[idx]
                    category = categories[idx]

                    print(f"\nProcessing file {idx}:")
                    print(f"Name: {name}")
                    print(f"Category: {category}")
                    print(f"File type: {file.content_type}")
                    print(f"File size: {file.size} bytes")

                    # Validate file
                    is_valid, error_message = validate_file(file)
                    if not is_valid:
                        raise ValidationError(error_message)

                    # Create file record
                    RecordFile.objects.create(
                        record=record,
                        uploaded_file=file,
                        display_name=name,
                        category=category,
                        type=file.content_type
                    )
                    print(f"Created file record for: {name}")

                print("\nAll files processed successfully")
                log_audit(request, "RECORD_CREATED", f"Created new record with UPIN: {record.UPIN}")
                return Response(RecordSerializer(record).data, status=status.HTTP_201_CREATED)

        except Exception as e:
            print(f"\nError creating record: {str(e)}")
            import traceback
            traceback.print_exc()
            return Response(
                {"error": f"Error creating record: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

# Modified RecordSearchView to handle specific 'UPIN' and 'PropertyOwnerName' parameters
class RecordSearchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        upin_param = request.query_params.get('UPIN', '').strip()
        property_owner_name_param = request.query_params.get('PropertyOwnerName', '').strip()

        if not upin_param and not property_owner_name_param:
            return Response({'error': 'Please provide either UPIN or Property Owner Name for search.'}, status=status.HTTP_400_BAD_REQUEST)

        # Start with all records
        records_queryset = Record.objects.all()

        # Apply filters based on provided parameters
        if upin_param:
            records_queryset = records_queryset.filter(UPIN__iexact=upin_param) # Case-insensitive exact match for UPIN
        
        if property_owner_name_param:
            records_queryset = records_queryset.filter(PropertyOwnerName__icontains=property_owner_name_param) # Case-insensitive contains for name

        # Check if any records were found after filtering
        if not records_queryset.exists():
            log_audit(request, "RECORD_SEARCHED", f"No records found for UPIN: {upin_param}, Name: {property_owner_name_param}")
            return Response({'error': 'No record found matching the provided UPIN and/or Property Owner Name.'}, status=status.HTTP_404_NOT_FOUND)
        
        log_audit(request, "RECORD_SEARCHED", f"Searched for record(s) by UPIN: {upin_param}, Name: {property_owner_name_param}")

        serializer = RecordSerializer(records_queryset, many=True)
        return Response(serializer.data)

# Edit or Delete a record by PK
class RecordDetailView(APIView):
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated]

    def get_object(self, pk):
        return get_object_or_404(Record, pk=pk)

    def put(self, request, pk):
        record = self.get_object(pk)
        files = request.FILES.getlist('uploaded_files')
        data = request.data.copy()
        data.pop('uploaded_files', None)

        serializer = RecordSerializer(record, data=data, partial=True, context={'request': request})
        if serializer.is_valid():
            updated_record = serializer.save()
            
            # --- Audit Log for UPDATE Record by PK ---
            log_audit(request, "RECORD_UPDATED", f"Updated record with ID: {pk} (UPIN: {updated_record.UPIN})")

            for f in files:
                RecordFile.objects.create(record=updated_record, uploaded_file=f)

            return Response(RecordSerializer(updated_record).data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        record = self.get_object(pk)
        upin_before_delete = record.UPIN # Capture UPIN before deletion
        record.delete()
        # --- Audit Log for DELETE Record ---
        log_audit(request, "RECORD_DELETED", f"Deleted record with ID: {pk} (UPIN: {upin_before_delete})")
        return Response(status=status.HTTP_204_NO_CONTENT)

# Update a record by UPIN (Already has log_audit)
class RecordUpdateByUPIN(APIView):
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated]

    def put(self, request, upin):
        print("\n=== Starting Record Update by UPIN ===")
        print(f"UPIN: {upin}")
        print(f"Request data keys: {list(request.data.keys())}")
        print(f"Request data: {dict(request.data)}")

        record = get_object_or_404(Record, UPIN=upin)
        print(f"Found record: {record.UPIN} - {record.PropertyOwnerName}")

        # Remove UPIN from request data since we're updating by UPIN
        update_data = request.data.copy()
        if 'UPIN' in update_data:
            del update_data['UPIN']

        serializer = RecordSerializer(record, data=update_data, partial=True, context={'request': request})
        if serializer.is_valid():
            updated_record = serializer.save()
            print(f"Record updated successfully: {updated_record.UPIN}")
            return Response(serializer.data, status=status.HTTP_200_OK)
        else:
            print(f"Serializer validation errors: {serializer.errors}")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# Search by Service of Estate
@api_view(['GET'])
@parser_classes([MultiPartParser, FormParser])
def search_records_by_service(request):
    if not request.user.is_authenticated:
        return Response({"detail": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)
    
    service = request.GET.get('ServiceOfEstate')
    kebele = request.GET.get('kebele')
    
    if not service:
        return Response({'error': 'ServiceOfEstate parameter is required'}, status=400)
    
    # Start with service filter
    records = Record.objects.filter(ServiceOfEstate=service)
    
    # Add kebele filter if provided
    if kebele:
        records = records.filter(kebele=kebele)
    else:
        # If no kebele filter, order by kebele
        records = records.order_by('kebele')
    
    if records.exists():
        log_audit(request, "SEARCH_BY_SERVICE", f"Searched records by Service of Estate: {service}" + (f" and Kebele: {kebele}" if kebele else ""))
    
    serializer = RecordSerializer(records, many=True)
    return Response(serializer.data, status=200)

# Search by Kebele
@api_view(['GET'])
@parser_classes([MultiPartParser, FormParser])
def search_records_by_kebele(request):
    if not request.user.is_authenticated:
        return Response({"detail": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)
    
    kebele = request.GET.get('kebele')
    if kebele:
       records = Record.objects.filter(kebele=kebele) 
       if records.exists():
           log_audit(request, "SEARCH_BY_KEBELE", f"Searched records by Kebele: {kebele}")
       serializer = RecordSerializer(records, many=True)
       return Response(serializer.data, status=200)
    return Response({'error': 'kebele parameter is required'}, status=400)

# Search by Proof of Possession
@api_view(['GET'])
@parser_classes([MultiPartParser, FormParser])
def search_records_by_proof(request):
    if not request.user.is_authenticated:
        return Response({"detail": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)
    
    proof = request.GET.get('proofOfPossession')
    kebele = request.GET.get('kebele')
    
    if not proof:
        return Response({'error': 'proofOfPossession parameter is required'}, status=400)
    
    # Start with proof filter
    records = Record.objects.filter(proofOfPossession=proof)
    
    # Add kebele filter if provided
    if kebele:
        records = records.filter(kebele=kebele)
    else:
        # If no kebele filter, order by kebele
        records = records.order_by('kebele')
    
    if records.exists():
        log_audit(request, "SEARCH_BY_PROOF", f"Searched records by Proof of Possession: {proof}" + (f" and Kebele: {kebele}" if kebele else ""))
    
    serializer = RecordSerializer(records, many=True)
    return Response(serializer.data, status=200)

# Search by Possession Status
@api_view(['GET'])
@parser_classes([MultiPartParser, FormParser])
def search_records_by_possession(request):
    if not request.user.is_authenticated:
        return Response({"detail": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)
    
    possession = request.GET.get('possessionStatus')
    kebele = request.GET.get('kebele')
    
    if not possession:
        return Response({'error': 'possessionStatus parameter is required'}, status=400)
    
    # Start with possession filter
    records = Record.objects.filter(possessionStatus=possession)
    
    # Add kebele filter if provided
    if kebele:
        records = records.filter(kebele=kebele)
    else:
        # If no kebele filter, order by kebele
        records = records.order_by('kebele')
    
    if records.exists():
        log_audit(request, "SEARCH_BY_POSSESSION", f"Searched records by Possession Status: {possession}" + (f" and Kebele: {kebele}" if kebele else ""))
    
    serializer = RecordSerializer(records, many=True)
    return Response(serializer.data, status=200)

class RecentRecordsView(ListAPIView):
    serializer_class = RecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # --- Audit Log for VIEW Recent Records ---
        log_audit(self.request, "VIEW_RECENT_RECORDS", "Viewed recent records dashboard section")
        return Record.objects.all().order_by('-created_at')[:4]

class ProofOfPossessionStats(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        stats = (
            Record.objects
            .values("proofOfPossession")
            .annotate(count=Count("proofOfPossession"))
            .order_by("-count")
        )
        # --- Audit Log for VIEW Stats ---
        log_audit(request, "VIEW_STATS_PROOF_POSSESSION", "Viewed Proof of Possession statistics")
        return Response(stats)

class ServiceOfEstateStats(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        stats = (
            Record.objects
            .values("ServiceOfEstate")
            .annotate(count=Count("ServiceOfEstate"))
            .order_by("-count")
        )
        # --- Audit Log for VIEW Stats ---
        log_audit(request, "VIEW_STATS_SERVICE_ESTATE", "Viewed Service of Estate statistics")
        return Response(stats)

@api_view(['GET'])
@parser_classes([MultiPartParser, FormParser])
def check_upin(request, upin):
    if not request.user.is_authenticated:
        return Response({"detail": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)
    
    exists = Record.objects.filter(UPIN=upin).exists()
    # --- Audit Log for UPIN Check ---
    log_audit(request, "UPIN_CHECK", f"Checked UPIN: {upin} (Exists: {exists})")
    return Response({"exists": exists}, status=200)

# Handles uploading files after a record is created (via UPIN) AND listing files for a record
@api_view(['GET', 'PUT'])
@parser_classes([MultiPartParser, FormParser])
def upload_record_files(request, upin):
    """
    Handles uploading files to a record identified by UPIN and retrieving files for a record.
    NOTE: This seems to be a duplicate of upload_files.
    Consider consolidating or clarifying its purpose.
    """
    if request.method == 'GET':
        record = get_object_or_404(Record, UPIN=upin)
        files = RecordFile.objects.filter(record=record)
        # --- Audit Log for VIEW Files ---
        log_audit(request, "FILES_VIEWED", f"Viewed files for record UPIN: {upin}")
        serializer = RecordFileSerializer(files, many=True)
        return Response(serializer.data)
    elif request.method == 'PUT': # This PUT is not used by the frontend for new files.
        record = get_object_or_404(Record, UPIN=upin)
        files = request.FILES.getlist('files')
        names = request.data.getlist('names[]') or request.data.getlist('names')
        categories = request.data.getlist('categories[]') or request.data.getlist('categories')

        if len(files) != len(names) or len(files) != len(categories):
            return Response({'error': 'Mismatch between files, names, and categories.'}, status=status.HTTP_400_BAD_REQUEST)

        # Iterate and save files
        for idx, file in enumerate(files):
            display_name = names[idx] if idx < len(names) else file.name
            category = categories[idx] if idx < len(categories) else "Uncategorized"
            content_type = file.content_type or mimetypes.guess_type(file.name)[0] or "Unknown"

            RecordFile.objects.create(
                record=record,
                uploaded_file=file,
                display_name=display_name,
                category=category,
                type=content_type
            )
        # --- Audit Log for File Uploads (duplicate function) ---
        log_audit(request, "FILES_UPLOADED_VIA_UPIN", f"Uploaded files to record UPIN: {upin} (via /api/files/<str:upin>/upload/)")
        return Response({'status': 'files uploaded successfully'}, status=status.HTTP_200_OK)

    return Response({'error': 'Method not allowed'}, status=405)


class RecordViewSet(viewsets.ModelViewSet):
    queryset = Record.objects.all()
    serializer_class = RecordSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def create(self, request, *args, **kwargs):
        print("\n=== Starting Record Creation via ViewSet ===")
        print("Request Files:", request.FILES)
        print("Request Data:", request.data)
        print("Request Data Keys:", list(request.data.keys()))

        files = request.FILES.getlist('files')
        names = request.data.getlist('names[]')
        categories = request.data.getlist('categories[]')

        print(f"Number of files: {len(files)}")
        print(f"File names: {names}")
        print(f"Categories: {categories}")

        # Extract record data (excluding file-related fields)
        record_data = {}
        for key in request.data:
            if key not in ['files', 'names[]', 'categories[]']:
                record_data[key] = request.data[key]

        print("Record data:", record_data)
        print("Record data keys:", list(record_data.keys()))

        try:
            # Validate and create record
            serializer = self.get_serializer(data=record_data)
            if not serializer.is_valid():
                print("Record validation errors:", serializer.errors)
                print("Invalid fields:", list(serializer.errors.keys()))
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

            with transaction.atomic():
                # Save the record
                record = serializer.save()
                print(f"Created record with UPIN: {record.UPIN}")

                # Process files
                for idx, file in enumerate(files):
                    if idx >= len(names) or idx >= len(categories):
                        print(f"Skipping file {idx} - missing name or category")
                        continue

                    name = names[idx]
                    category = categories[idx]

                    print(f"\nProcessing file {idx}:")
                    print(f"Name: {name}")
                    print(f"Category: {category}")
                    print(f"File type: {file.content_type}")
                    print(f"File size: {file.size} bytes")

                    # Validate file
                    is_valid, error_message = validate_file(file)
                    if not is_valid:
                        raise ValidationError(error_message)

                    # Create file record
                    RecordFile.objects.create(
                        record=record,
                        uploaded_file=file,
                        display_name=name,
                        category=category,
                        type=file.content_type
                    )
                    print(f"Created file record for: {name}")

                print("\nAll files processed successfully")
                log_audit(request, "RECORD_CREATED", f"Created new record with UPIN: {record.UPIN}")
                return Response(serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            print(f"\nError creating record: {str(e)}")
            import traceback
            traceback.print_exc()
            return Response(
                {"error": f"Error creating record: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def list(self, request, *args, **kwargs):
        # Grab query parameters
        upin = request.query_params.get("upin")
        name = request.query_params.get("PropertyOwnerName")
        kebele = request.query_params.get("kebele")
        status_filter = request.query_params.get("status")
        current_editor = request.query_params.get("current_editor")
        archive_code = request.query_params.get("ExistingArchiveCode")

        # Start with base queryset
        qs = self.get_queryset()

        # Apply filters if present
        if upin:
            qs = qs.filter(UPIN__iexact=upin)
            log_audit(request, "RECORD_LIST_SEARCH", f"Searched record list by UPIN: {upin}")

        if name:
            qs = qs.filter(PropertyOwnerName__icontains=name)
            log_audit(request, "RECORD_LIST_SEARCH", f"Searched record list by Owner Name: {name}")

        if kebele:
            qs = qs.filter(kebele__iexact=kebele)
            log_audit(request, "RECORD_LIST_SEARCH", f"Filtered record list by kebele: {kebele}")

        if status_filter:
            qs = qs.filter(status=status_filter)
            log_audit(request, "RECORD_LIST_SEARCH", f"Filtered record list by status: {status_filter}")

        if current_editor == "me":
            qs = qs.filter(current_editor=request.user)
            log_audit(request, "RECORD_LIST_SEARCH", f"Filtered record list for current editor: {request.user.username}")

        if archive_code:
            qs = qs.filter(ExistingArchiveCode__iexact=archive_code)
            log_audit(request, "RECORD_LIST_SEARCH", f"Searched record list by Archive Code: {archive_code}")

        # If any filter applied, return filtered list
        if upin or name or kebele or status_filter or current_editor or archive_code:
            serializer = self.get_serializer(qs, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)

        # Otherwise, no filters: return full list
        log_audit(request, "RECORD_LIST_VIEW", "Viewed full record list")
        return super().list(request, *args, **kwargs)

    @action(detail=False, methods=["get"], url_path="search")
    def search(self, request):
        """
        GET /api/records/search/?UPIN=...&PropertyOwnerName=...
        Handles search by specific UPIN and/or PropertyOwnerName.
        """
        upin_param = request.query_params.get('UPIN', '').strip()
        property_owner_name_param = request.query_params.get('PropertyOwnerName', '').strip()

        if not upin_param and not property_owner_name_param:
            return Response({'error': 'Please provide either UPIN or Property Owner Name for search.'}, status=status.HTTP_400_BAD_REQUEST)

        records_queryset = self.get_queryset()

        if upin_param:
            records_queryset = records_queryset.filter(UPIN__iexact=upin_param)
        
        if property_owner_name_param:
            records_queryset = records_queryset.filter(PropertyOwnerName__icontains=property_owner_name_param)

        # If both are provided, ensure that the records found match both conditions
        # If one is provided, it will filter by that one.
        
        if not records_queryset.exists():
            log_audit(request, "RECORD_SEARCHED", f"No records found for UPIN: {upin_param}, Name: {property_owner_name_param}")
            return Response({'error': 'No record found matching the provided UPIN and/or Property Owner Name.'}, status=status.HTTP_404_NOT_FOUND)
        
        log_audit(request, "RECORD_SEARCHED", f"Searched for record(s) by UPIN: {upin_param}, Name: {property_owner_name_param}")

        serializer = self.get_serializer(records_queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET', 'PUT'])
@parser_classes([MultiPartParser, FormParser])
def upload_files(request, upin):
    """
    Handles uploading files to a record identified by UPIN and retrieving files for a record.
    NOTE: This seems to be a duplicate of upload_record_files.
    Consider consolidating or clarifying its purpose.
    """
    if not request.user.is_authenticated:
        return Response({"detail": "Authentication credentials were not provided."}, status=status.HTTP_401_UNAUTHORIZED)
    
    record = get_object_or_404(Record, UPIN=upin)

    if request.method == 'GET':
        files = RecordFile.objects.filter(record=record)
        # It's important to return an empty list if no files are found, not a 404
        # to match frontend expectation of an array of files.
        serializer = RecordFileSerializer(files, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    elif request.method == 'PUT':
        files = request.FILES.getlist('files')
        names = request.data.getlist('names[]') or request.data.getlist('names')
        categories = request.data.getlist('categories[]') or request.data.getlist('categories')

        if len(files) != len(names) or len(files) != len(categories):
            return Response({'error': 'Mismatch between files, names, and categories.'}, status=status.HTTP_400_BAD_REQUEST)

        for idx, file in enumerate(files):
            display_name = names[idx] if idx < len(names) else file.name
            category = categories[idx] if idx < len(categories) else "Uncategorized"
            content_type = file.content_type or mimetypes.guess_type(file.name)[0] or "Unknown"

            RecordFile.objects.create(
                record=record,
                uploaded_file=file,
                display_name=display_name,
                category=category,
                type=content_type
            )
        # --- Audit Log for File Uploads (duplicate function) ---
        log_audit(request, "FILES_UPLOADED_VIA_UPIN", f"Uploaded files to record UPIN: {upin} (via /api/files/<str:upin>/upload/)")
        return Response({'status': 'files uploaded successfully'}, status=status.HTTP_200_OK)

    return Response({'error': 'Method not allowed'}, status=405)


class UploadFileView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, upin):
        record = get_object_or_404(Record, UPIN=upin)
        uploaded_file = request.FILES.get("uploaded_file")
        display_name = request.data.get("display_name")
        category = request.data.get("category", "additional")
        
        if not uploaded_file or not display_name:
            return Response(
                {"error": "Both file and display name are required."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate file
        is_valid, error_message = validate_file(uploaded_file)
        if not is_valid:
            return Response({"error": error_message}, status=status.HTTP_400_BAD_REQUEST)

        # Compress image if it's an image file
        content_type = uploaded_file.content_type
        if content_type.startswith('image/'):
            uploaded_file = compress_image(uploaded_file)

        try:
            # Create new file
            record_file = RecordFile.objects.create(
                record=record,
                uploaded_file=uploaded_file,
                display_name=display_name,
                category=category,
                type=content_type
            )
            
            log_audit(request, "FILE_UPLOADED_SINGLE", f"Uploaded file '{display_name}' to record UPIN: {upin}")
            return Response(RecordFileSerializer(record_file).data, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response(
                {"error": f"Error saving file: {str(e)}"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class ReplaceFileView(APIView):
    permission_classes = [IsAuthenticated]
    
    def put(self, request, fileId):
        file_obj = get_object_or_404(RecordFile, id=fileId)
        uploaded_file = request.FILES.get('uploaded_file')
        display_name = request.data.get("display_name", file_obj.display_name)
        
        if not uploaded_file:
            return Response({'error': 'No file provided.'}, status=status.HTTP_400_BAD_REQUEST)
            
        # Validate file
        is_valid, error_message = validate_file(uploaded_file)
        if not is_valid:
            return Response({"error": error_message}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Compress image if it's an image file
            content_type = uploaded_file.content_type
            if content_type.startswith('image/'):
                uploaded_file = compress_image(uploaded_file)

            # Delete old file if it exists
            if file_obj.uploaded_file:
                old_path = file_obj.uploaded_file.path
                if os.path.exists(old_path):
                    os.remove(old_path)

            # Update file object
            file_obj.uploaded_file = uploaded_file
            file_obj.display_name = display_name
            file_obj.type = content_type
            file_obj.save()

            log_audit(request, "FILE_REPLACED", f"Replaced file ID: {fileId} for record: {file_obj.record.UPIN}")
            return Response({'message': 'File replaced successfully.'}, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response(
                {'error': f'Error replacing file: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class DeleteFileView(APIView):
    permission_classes = [IsAuthenticated]
    def delete(self, request, fileId):
        file = get_object_or_404(RecordFile, id=fileId)
        if file.category == "required":
            return Response(
                {"error": "Required files cannot be deleted."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        record_upin = file.record.UPIN # Get UPIN before deletion
        file.delete()
        # --- Audit Log for File Deletion ---
        log_audit(request, "FILE_DELETED", f"Deleted file ID: {fileId} from record: {record_upin}")
        return Response(status=status.HTTP_204_NO_CONTENT)

class RecordUpdateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def put(self, request, upin):
        print("\n=== Starting Record Update ===")
        print("UPIN:", upin)
        print("Request Files:", request.FILES)
        print("Request Data:", request.data)

        record = Record.objects.filter(UPIN=upin).first()
        if not record:
            return Response({"error": "Record not found."}, status=status.HTTP_404_NOT_FOUND)

        try:
            with transaction.atomic():
                # Handle record data first
                record_data = {}
                for key in request.data:
                    if key not in ['files', 'existing_file_ids[]', 'names[]', 'categories[]']:
                        value = request.data[key]
                        # Handle empty values for specific fields
                        if key == 'NumberOfPages' and (value == '' or value is None):
                            record_data[key] = None
                        elif key in ['LastTaxPaymtDate', 'lastDatePayPropTax', 'EndLeasePayPeriod'] and (value == '' or value is None):
                            record_data[key] = None
                        elif key in ['unpaidTaxDebt', 'unpaidPropTaxDebt', 'unpaidLeaseDebt'] and (value == '' or value is None):
                            record_data[key] = None
                        else:
                            record_data[key] = value

                print("\nProcessing record data:", record_data)

                serializer = RecordSerializer(record, data=record_data, partial=True)
                if not serializer.is_valid():
                    print("Serializer errors:", serializer.errors)
                    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
                
                updated_record = serializer.save()

                # Handle existing files
                existing_file_ids = request.data.getlist('existing_file_ids[]')
                print("\nExisting file IDs to keep:", existing_file_ids)

                if existing_file_ids:
                    # Convert to integers and filter out invalid values
                    existing_file_ids = [int(id_) for id_ in existing_file_ids if str(id_).isdigit()]
                    # Delete files not in the keep list
                    deleted_count = RecordFile.objects.filter(record=record).exclude(id__in=existing_file_ids).delete()
                    print(f"Deleted {deleted_count[0]} files not in keep list")

                # Handle new files
                files = request.FILES.getlist('files')
                names = request.data.getlist('names[]')
                categories = request.data.getlist('categories[]')

                print(f"\nProcessing {len(files)} new files")
                print("File names:", names)
                print("Categories:", categories)

                # Validate total number of files
                current_files = RecordFile.objects.filter(record=record).count()
                if current_files + len(files) > 20:
                    raise ValidationError("Maximum number of files (20) would be exceeded.")

                # Process new files
                for idx, file in enumerate(files):
                    if idx >= len(names) or idx >= len(categories):
                        print(f"Skipping file {idx} due to missing name or category")
                        continue

                    print(f"Processing file {idx}: {names[idx]}")
                    print(f"File type: {file.content_type}")
                    print(f"File size: {file.size} bytes")

                    # Validate file
                    is_valid, error_message = validate_file(file)
                    if not is_valid:
                        raise ValidationError(error_message)

                    # Check if a file with this name already exists
                    existing_file = RecordFile.objects.filter(
                        record=record,
                        display_name=names[idx]
                    ).first()

                    if existing_file:
                        print(f"Found existing file with name: {names[idx]} - Updating")
                        # Update the existing file
                        existing_file.uploaded_file = file
                        existing_file.category = categories[idx]
                        existing_file.type = file.content_type
                        existing_file.save()
                        print(f"Updated existing file: {existing_file.id}")
                    else:
                        print(f"Creating new file: {names[idx]}")
                        # Compress image if applicable
                        if file.content_type.startswith('image/'):
                            file = compress_image(file)

                        # Create new file record
                        new_file = RecordFile.objects.create(
                            record=record,
                            uploaded_file=file,
                            display_name=names[idx],
                            category=categories[idx],
                            type=file.content_type
                        )
                        print(f"Created new file record: {new_file.id}")

                print("\nFile processing complete")
                print("=== Record Update Complete ===\n")
                return Response(RecordSerializer(updated_record).data, status=status.HTTP_200_OK)

        except ValidationError as e:
            print("\nValidation error:", str(e))
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            print("\nUnexpected error:", str(e))
            return Response(
                {"error": f"Error updating record: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class AuditLogListView(generics.ListAPIView):
    queryset = AuditLog.objects.all().order_by('-timestamp')
    serializer_class = AuditLogSerializer
    permission_classes = [IsAdminUser]

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_metrics(request):
    # Check if user has admin panel access (Administrators or Viewers)
    if not request.user.is_staff and not request.user.groups.filter(name__in=['Administrators', 'Viewers']).exists():
        return Response({'error': 'You do not have permission to access dashboard metrics.'}, status=403)
    
    total_records = Record.objects.count()
    User = get_user_model()
    registered_users = User.objects.count()
    
    # Reports Generated: Now explicitly tracking "REPORT_GENERATED"
    # Also include "VIEW" actions if those are considered "reports" for the dashboard metric.
    reports_generated = AuditLog.objects.filter(action__in=['REPORT_GENERATED', 'VIEW']).count() 

    now = timezone.now()
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    files_uploaded = RecordFile.objects.filter(uploaded_at__gte=start_of_month).count()
    seven_days_ago = now - timedelta(days=7)
    recent_users = (
        AuditLog.objects.filter(action="LOGIN", timestamp__gte=seven_days_ago)
        .values_list("user", flat=True)
        .distinct()
        .count()
    )
    
    # New metrics for file routing system
    today = now.date()
    today_start = timezone.make_aware(timezone.datetime.combine(today, timezone.datetime.min.time()))
    today_end = timezone.make_aware(timezone.datetime.combine(today, timezone.datetime.max.time()))
    
    # Count workflow actions from audit logs for today
    workflow_actions = AuditLog.objects.filter(
        action__in=['ACCEPTED', 'RETURNED', 'REJECTED', 'CONFIRMED_ARRIVAL'],
        timestamp__range=(today_start, today_end)
    ).count()
    
    overdue_files = Record.objects.filter(
        status__in=['DISPATCHED', 'WITH_EDITOR']
    ).filter(
        dispatched_at__lt=now - timedelta(hours=48)
    ).count()

    # --- Income Statistics ---
    def safe_float(val):
        try:
            return float(val)
        except (TypeError, ValueError):
            return 0.0

    # Income Today
    records_today = Record.objects.filter(created_at__date=today)
    income_today = sum(
        safe_float(r.FirstAmount) + safe_float(r.SecondAmount) + safe_float(r.ThirdAmount)
        for r in records_today
    )

    # Income This Week (last 7 days)
    records_week = Record.objects.filter(created_at__gte=seven_days_ago)
    income_week = sum(
        safe_float(r.FirstAmount) + safe_float(r.SecondAmount) + safe_float(r.ThirdAmount)
        for r in records_week
    )

    # Income This Month
    records_month = Record.objects.filter(created_at__year=now.year, created_at__month=now.month)
    income_month = sum(
        safe_float(r.FirstAmount) + safe_float(r.SecondAmount) + safe_float(r.ThirdAmount)
        for r in records_month
    )

    # Income This Year
    records_year = Record.objects.filter(created_at__year=now.year)
    income_year = sum(
        safe_float(r.FirstAmount) + safe_float(r.SecondAmount) + safe_float(r.ThirdAmount)
        for r in records_year
    )

    # Total space size in hectare (sum in Python, since spaceSize is a CharField)
    all_space_sizes = Record.objects.values_list('spaceSize', flat=True)
    total_space_m2 = sum(safe_float(val) for val in all_space_sizes)
    total_space_hectare = round(total_space_m2 / 10000, 2)

    return Response({
        "totalRecords": total_records,
        "registeredUsers": registered_users,
        "reportsGenerated": reports_generated,
        "filesUploaded": files_uploaded,
        "recentActiveUsers": recent_users,
        "editsToday": workflow_actions,
        "overdueFiles": overdue_files,
        # --- Income statistics ---
        "incomeToday": income_today,
        "incomeThisWeek": income_week,
        "incomeThisMonth": income_month,
        "incomeThisYear": income_year,
        "totalSpaceSizeHectare": total_space_hectare,
    })

# --- Additional functions from previous context, ensuring they are not duplicated if already present ---
def log_login(request, username):
    role = None
    if request.user.is_authenticated:
        role = request.user.groups.first().name if request.user.groups.exists() else None
    log_audit(request, "LOGIN", f"User {username} logged in.", username=username, role=role)

def log_logout(request, username):
    role = None
    if request.user.is_authenticated:
        role = request.user.groups.first().name if request.user.groups.exists() else None
    log_audit(request, "LOGOUT", f"User {username} logged out.", username=username, role=role)

@api_view(['GET'])
def amount_paid_statistics(request):
    first_paid = Record.objects.filter(FirstAmount__gt=0).count()
    second_paid = Record.objects.filter(SecondAmount__gt=0).count()
    third_paid = Record.objects.filter(ThirdAmount__gt=0).count()
    return Response([
        {"name": "FirstAmount Paid", "count": first_paid},
        {"name": "SecondAmount Paid", "count": second_paid},
        {"name": "ThirdAmount Paid", "count": third_paid},
    ])

# Note: AuditLogListView is defined twice in your original code.
# The `generics.ListAPIView` version is generally preferred.
# I'm keeping the `generics` version.

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def recent_records(request):
    # Check if user has admin panel access (Administrators or Viewers)
    if not request.user.is_staff and not request.user.groups.filter(name__in=['Administrators', 'Viewers']).exists():
        return Response({'error': 'You do not have permission to access recent records.'}, status=403)
    
    records = Record.objects.order_by('-id')[:10]
    data = [
        {
            "id": r.id,
            "UPIN": r.UPIN,
            "owner": getattr(r, "owner", ""),
            "created_at": r.created_at.isoformat() if hasattr(r, "created_at") else "",
        }
        for r in records
    ]
    return Response(data)

class UserListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        User = get_user_model()
        users = User.objects.all()
        data = [{"id": u.id, "username": u.username, "email": u.email} for u in users]
        return Response(data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def secure_file_access(request, file_id):
    try:
        # Get the file record
        file_record = RecordFile.objects.get(id=file_id)
        
        # Check if user has permission to access this file
        if not has_permission(request.user, file_record):
            return Response({"error": "You don't have permission to access this file"}, status=status.HTTP_403_FORBIDDEN)
        
        # Get the file path
        file_path = file_record.uploaded_file.path
        
        # Check if file exists
        if not os.path.exists(file_path):
            return Response({"error": "File not found"}, status=status.HTTP_404_NOT_FOUND)
        
        # Get the file extension and determine content type
        file_extension = os.path.splitext(file_path)[1].lower()
        content_type = {
            '.pdf': 'application/pdf',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.doc': 'application/msword',
            '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            '.xls': 'application/vnd.ms-excel',
            '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }.get(file_extension, 'application/octet-stream')
        
        # Open the file in binary mode
        with open(file_path, 'rb') as file:
            response = HttpResponse(file.read(), content_type=content_type)
            
            # Set the Content-Disposition header to force download
            filename = file_record.display_name or os.path.basename(file_record.uploaded_file.name)
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            
            # Set additional headers to prevent caching
            response['Cache-Control'] = 'no-cache, no-store, must-revalidate'
            response['Pragma'] = 'no-cache'
            response['Expires'] = '0'
            
            # Log the file access
            log_audit(request, "FILE_VIEWED", f"Downloaded file: {filename}")
            
            return response
            
    except RecordFile.DoesNotExist:
        return Response({"error": "File not found"}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

def has_permission(user, file_record):
    """
    Check if user has permission to access the file
    """
    # Allow staff (Administrators)
    if user.is_staff:
        return True

    # Allow the creator of the record (if you have this field)
    if hasattr(file_record.record, "created_by") and file_record.record.created_by == user:
        return True

    # Allow users in "Standard Users" or "Editors" groups
    if user.groups.filter(name__in=["Standard Users", "Editors"]).exists():
        return True

    return False

class RecordFileViewSet(viewsets.ModelViewSet):
    queryset = RecordFile.objects.all()
    serializer_class = RecordFileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """
        Optionally restricts the returned files to a given record,
        by filtering against a `record` query parameter in the URL.
        """
        queryset = RecordFile.objects.all()
        record_id = self.request.query_params.get('record', None)
        if record_id is not None:
            queryset = queryset.filter(record_id=record_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save()
        log_audit(self.request, "FILE_CREATED", f"Created new file: {serializer.instance.display_name}")

    def perform_update(self, serializer):
        serializer.save()
        log_audit(self.request, "FILE_UPDATED", f"Updated file: {serializer.instance.display_name}")

    def perform_destroy(self, instance):
        file_name = instance.display_name
        instance.delete()
        log_audit(self.request, "FILE_DELETED", f"Deleted file: {file_name}")

class AuditLogViewSet(viewsets.ModelViewSet):
    queryset = AuditLog.objects.all().order_by('-timestamp')
    serializer_class = AuditLogSerializer
    permission_classes = [IsAdminUser]  # Only admin users can access audit logs

    def get_queryset(self):
        """
        Optionally restricts the returned logs by filtering against query parameters
        """
        queryset = AuditLog.objects.all().order_by('-timestamp')
        
        # Filter by user
        user = self.request.query_params.get('user', None)
        if user is not None:
            queryset = queryset.filter(user=user)
            
        # Filter by action
        action = self.request.query_params.get('action', None)
        if action is not None:
            queryset = queryset.filter(action=action)
            
        # Filter by date range
        start_date = self.request.query_params.get('start_date', None)
        end_date = self.request.query_params.get('end_date', None)
        if start_date:
            queryset = queryset.filter(timestamp__gte=start_date)
        if end_date:
            queryset = queryset.filter(timestamp__lte=end_date)
            
        return queryset

    def perform_create(self, serializer):
        serializer.save()
        # No need to log audit log creation as it would create an infinite loop

    def perform_update(self, serializer):
        serializer.save()
        # No need to log audit log updates as it would create an infinite loop

    def perform_destroy(self, instance):
        instance.delete()
        # No need to log audit log deletion as it would create an infinite loop

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_users(request):
    """
    Get a list of all users in the system.
    Accessible by admin panel users (Administrators and Viewers).
    """
    # Check if user has admin panel access (Administrators or Viewers)
    if not request.user.is_staff and not request.user.groups.filter(name__in=['Administrators', 'Viewers']).exists():
        return Response({'error': 'You do not have permission to access user data.'}, status=403)
    
    User = get_user_model()
    users = User.objects.all()
    data = [{"id": user.id, "username": user.username, "email": user.email} for user in users]
    return Response(data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_notifications(request):
    """Get notifications for the current user."""
    notifications = Notification.objects.filter(recipient=request.user)
    serializer = NotificationSerializer(notifications, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, notification_id):
    """Mark a notification as read."""
    try:
        notification = Notification.objects.get(id=notification_id, recipient=request.user)
        notification.read = True
        notification.save()
        return Response({'status': 'success'})
    except Notification.DoesNotExist:
        return Response({'error': 'Notification not found'}, status=404)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request):
    """Mark all notifications as read for the current user."""
    Notification.objects.filter(recipient=request.user, read=False).update(read=True)
    return Response({'status': 'success'})

def create_notification(recipient, notification_type, title, message, sender=None, record=None):
    """Helper function to create notifications."""
    Notification.objects.create(
        recipient=recipient,
        sender=sender,
        notification_type=notification_type,
        title=title,
        message=message,
        record=record
    )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def record_holders(request, upin):
    """List all holders for a record, most recent first."""
    record = get_object_or_404(Record, UPIN=upin)
    holders = record.holders.order_by('-checked_out_at')
    serializer = RecordHolderSerializer(holders, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def record_checkout(request, upin):
    """Check out a record (creates a RecordHolder entry)."""
    # Check if user has permission to check out files
    if not request.user.is_staff and not request.user.groups.filter(name__in=['Editors', 'Administrators']).exists():
        return Response({'error': 'You do not have permission to check out files.'}, status=403)
    
    record = get_object_or_404(Record, UPIN=upin)
    user = request.user
    department = request.data.get('department', '')
    reason = request.data.get('reason', '')
    if not reason:
        return Response({'error': 'Reason is required.'}, status=400)
    
    # Check if file is already checked out
    active_holder = record.holders.filter(status='checked_out').first()
    if active_holder:
        return Response({'error': 'This file is already checked out.'}, status=400)
    
    holder = RecordHolder.objects.create(
        record=record,
        user=user,
        department=department,
        reason=reason,
        status='checked_out',
    )
    print(f"Created RecordHolder: {holder.id} for record {record.UPIN} with reason: {reason}")
    # --- Audit Log ---
    AuditLog.objects.create(
        user=str(user),
        action="CHECKED_OUT",
        details=f"Checked out record {record.UPIN} (Dept: {department}) Reason: {reason}",
        ip_address=request.META.get("REMOTE_ADDR"),
        role=user.groups.first().name if user.groups.exists() else "User",
    )
    
    # Create notification for admins/staff about the checkout
    admin_users = get_user_model().objects.filter(is_staff=True)
    for admin_user in admin_users:
        if admin_user != user:  # Don't notify the user who did the action
            create_notification(
                recipient=admin_user,
                notification_type='file_checkout',
                title=f'New File Assigned: {record.UPIN}',
                message=f'{user.get_full_name() or user.username} checked out file {record.UPIN} for {department}. Reason: {reason}',
                sender=user,
                record=record
            )
    
    serializer = RecordHolderSerializer(holder)
    return Response(serializer.data, status=201)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def record_return(request, upin):
    """Return a record (updates the most recent checked_out RecordHolder)."""
    # Check if user has permission to return files
    if not request.user.is_staff and not request.user.groups.filter(name__in=['Editors', 'Administrators']).exists():
        return Response({'error': 'You do not have permission to return files.'}, status=403)
    
    record = get_object_or_404(Record, UPIN=upin)
    return_reason = request.data.get('reason', '')
    user = request.user
    if not return_reason:
        return Response({'error': 'Reason is required.'}, status=400)
    
    holder = record.holders.filter(status='checked_out').order_by('-checked_out_at').first()
    if not holder:
        return Response({'error': 'No checked-out holder found.'}, status=400)
    
    # Preserve the original checkout reason and add return reason
    original_reason = holder.reason
    combined_reason = f"CHECKOUT: {original_reason} | RETURN: {return_reason}"
    
    holder.status = 'returned'
    holder.checked_in_at = timezone.now()
    holder.reason = combined_reason  # Preserve both checkout and return reasons
    holder.save()
    
    # --- Audit Log ---
    AuditLog.objects.create(
        user=str(user),
        action="RETURNED",
        details=f"Returned record {record.UPIN} Reason: {return_reason}",
        ip_address=request.META.get("REMOTE_ADDR"),
        role=user.groups.first().name if user.groups.exists() else "User",
    )
    
    # Create notification for the original holder about the return
    if holder.user and holder.user != user:
        create_notification(
            recipient=holder.user,
            notification_type='file_return',
            title=f'File Returned: {record.UPIN}',
            message=f'File {record.UPIN} has been returned by {request.user.get_full_name()}. Please confirm arrival.',
            sender=user,
            record=record
        )
    
    serializer = RecordHolderSerializer(holder)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def record_holder_history(request, upin):
    """Return all holder history for a record, most recent first."""
    record = get_object_or_404(Record, UPIN=upin)
    holders = record.holders.order_by('-checked_out_at')
    serializer = RecordHolderSerializer(holders, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_holder_history(request, upin):
    """Export holder history as CSV."""
    import csv
    from django.http import HttpResponse
    
    record = get_object_or_404(Record, UPIN=upin)
    holders = record.holders.order_by('-checked_out_at')
    
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="holder_history_{upin}.csv"'
    
    writer = csv.writer(response)
    writer.writerow(['User', 'Department', 'Checked Out At', 'Checked In At', 'Status', 'Checkout Reason', 'Return Reason'])
    
    for holder in holders:
        user_name = holder.user.get_full_name() or holder.user.username if holder.user else "Unknown"
        
        # Parse the combined reason
        checkout_reason = ""
        return_reason = ""
        
        if holder.reason:
            if "CHECKOUT:" in holder.reason and "RETURN:" in holder.reason:
                parts = holder.reason.split(" | ")
                checkout_part = next((p for p in parts if p.startswith("CHECKOUT:")), "")
                return_part = next((p for p in parts if p.startswith("RETURN:")), "")
                
                checkout_reason = checkout_part.replace("CHECKOUT:", "").strip()
                return_reason = return_part.replace("RETURN:", "").strip()
            else:
                # If it's just a single reason (old format or checkout only)
                if holder.status == "checked_out":
                    checkout_reason = holder.reason
                else:
                    return_reason = holder.reason
        
        writer.writerow([
            user_name,
            holder.department,
            holder.checked_out_at.strftime('%Y-%m-%d %H:%M:%S') if holder.checked_out_at else '',
            holder.checked_in_at.strftime('%Y-%m-%d %H:%M:%S') if holder.checked_in_at else '',
            holder.status,
            checkout_reason,
            return_reason
        ])
    
    return response

class IsStaffOrAdministratorGroup(BasePermission):
    """
    Allow if user.is_staff OR user is in 'Administrators' group.
    """
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return user.is_staff or user.groups.filter(name='Administrators').exists()

# Department Management Views
class DepartmentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing departments and department memberships
    """
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer

    def get_permissions(self):
        """
        Allow list/retrieve for any authenticated user.
        Allow create/update/delete only for staff or users in 'Administrators' group.
        """
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsStaffOrAdministratorGroup()]
    
    @action(detail=True, methods=['get', 'post', 'delete'])
    def members(self, request, pk=None):
        """Manage department members"""
        department = self.get_object()
        
        if request.method == 'GET':
            memberships = DepartmentMembership.objects.filter(department=department)
            serializer = DepartmentMembershipSerializer(memberships, many=True)
            return Response(serializer.data)
        
        elif request.method == 'POST':
            user_id = request.data.get('user_id')
            if not user_id:
                return Response({'error': 'user_id is required'}, status=400)
            
            try:
                user = get_user_model().objects.get(id=user_id)
                membership, created = DepartmentMembership.objects.get_or_create(
                    user=user, department=department
                )
                if created:
                    log_audit(request, "DEPARTMENT_MEMBER_ADDED", 
                             f"Added {user.username} to department {department.name}")
                serializer = DepartmentMembershipSerializer(membership)
                return Response(serializer.data, status=201 if created else 200)
            except get_user_model().DoesNotExist:
                return Response({'error': 'User not found'}, status=404)
        
        elif request.method == 'DELETE':
            user_id = request.data.get('user_id')
            if not user_id:
                return Response({'error': 'user_id is required'}, status=400)
            
            try:
                membership = DepartmentMembership.objects.get(
                    user_id=user_id, department=department
                )
                user_name = membership.user.username
                membership.delete()
                log_audit(request, "DEPARTMENT_MEMBER_REMOVED", 
                         f"Removed {user_name} from department {department.name}")
                return Response({'message': 'Member removed successfully'})
            except DepartmentMembership.DoesNotExist:
                return Response({'error': 'Membership not found'}, status=404)

# File Workflow Views
class DispatchFileView(APIView):
    """
    Dispatch files to departments and editors
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        record_ids = request.data.get('record_ids', [])
        department_id = request.data.get('department_id')
        editor_id = request.data.get('editor_id')
        reason = request.data.get('reason', '').strip()
        
        if not record_ids or not department_id or not editor_id:
            return Response({
                'error': 'record_ids, department_id, and editor_id are required'
            }, status=400)
        if not reason:
            return Response({'error': 'Reason is required for dispatch.'}, status=400)
        
        try:
            department = Department.objects.get(id=department_id)
            editor = get_user_model().objects.get(id=editor_id)
            
            # Verify editor belongs to department
            if not DepartmentMembership.objects.filter(user=editor, department=department).exists():
                return Response({
                    'error': 'Editor does not belong to the specified department'
                }, status=400)
            
            records = Record.objects.filter(id__in=record_ids, status='IN_FILE_ROOM')
            if not records.exists():
                return Response({
                    'error': 'No valid records found for dispatch'
                }, status=400)
            
            dispatched_count = 0
            for record in records:
                record.status = 'DISPATCHED'
                record.current_department = department
                record.current_editor = editor
                record.dispatched_at = timezone.now()
                record.save()

                # Create RecordHolder entry for each dispatched file
                holder = RecordHolder.objects.create(
                    record=record,
                    user=editor,
                    department=department.name,
                    reason=reason,
                    status='checked_out',
                )
                print(f"Created RecordHolder: {holder.id} for record {record.UPIN} with reason: {reason}")

                # Create audit log with reason
                log_audit(
                    request,
                    "DISPATCHED",
                    f"Dispatched record {record.UPIN} to {department.name} - {editor.get_full_name()} | Reason: {reason}"
                )

                # Create notification for editor
                Notification.objects.create(
                    recipient=editor,
                    notification_type='file_dispatch',
                    title=f'New File Assigned: {record.UPIN}',
                    message=f'You have been assigned file {record.UPIN} from {record.PropertyOwnerName}',
                    sender=request.user,
                    record=record
                )
                
                dispatched_count += 1
            
            return Response({
                'message': f'Successfully dispatched {dispatched_count} files',
                'dispatched_count': dispatched_count
            })
            
        except (Department.DoesNotExist, get_user_model().DoesNotExist):
            return Response({'error': 'Department or editor not found'}, status=404)

class AcceptFileView(APIView):
    """
    Accept files by editors
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, record_id):
        try:
            record = Record.objects.get(id=record_id, current_editor=request.user)
            
            if record.status != 'DISPATCHED':
                return Response({
                    'error': 'File is not in DISPATCHED status'
                }, status=400)
            
            record.status = 'WITH_EDITOR'
            record.accepted_at = timezone.now()
            record.save()
            
            log_audit(request, "ACCEPTED", 
                     f"Accepted record {record.UPIN}")
            
            return Response({
                'message': 'File accepted successfully',
                'record': RecordSerializer(record).data
            })
            
        except Record.DoesNotExist:
            return Response({'error': 'Record not found'}, status=404)

class ReturnFileView(APIView):
    """
    Return files to file room
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, record_id):
        reason = request.data.get('reason', '').strip()
        if not reason:
            return Response({'error': 'Reason is required for return.'}, status=400)
        try:
            record = Record.objects.get(id=record_id, current_editor=request.user)
            
            if record.status != 'WITH_EDITOR':
                return Response({
                    'error': 'File is not in WITH_EDITOR status'
                }, status=400)
            
            record.status = 'PENDING_RETURN'
            record.returned_at = timezone.now()
            record.save()

            # Update the most recent checked_out RecordHolder
            holder = record.holders.filter(status='checked_out').order_by('-checked_out_at').first()
            if holder:
                original_reason = holder.reason
                combined_reason = f"CHECKOUT: {original_reason} | RETURN: {reason}"
                holder.status = 'returned'
                holder.checked_in_at = timezone.now()
                holder.reason = combined_reason
                holder.save()

            log_audit(
                request,
                "RETURNED",
                f"Returned record {record.UPIN} to file room | Reason: {reason}"
            )
            
            # Create notification for file room operators (File Tracker group)
            file_tracker_users = get_user_model().objects.filter(
                groups__name='File Tracker'
            )
            for user in file_tracker_users:
                if user != request.user:
                    Notification.objects.create(
                        recipient=user,
                        notification_type='file_return',
                        title=f'File Returned: {record.UPIN}',
                        message=f'File {record.UPIN} has been returned by {request.user.get_full_name()}. Please confirm arrival.',
                        sender=request.user,
                        record=record
                    )
            
            # Also notify admins
            admin_users = get_user_model().objects.filter(is_staff=True)
            for admin in admin_users:
                if admin != request.user and admin not in file_tracker_users:
                    Notification.objects.create(
                        recipient=admin,
                        notification_type='file_return',
                        title=f'File Returned: {record.UPIN}',
                        message=f'File {record.UPIN} has been returned by {request.user.get_full_name()}',
                        sender=request.user,
                        record=record
                    )
            
            return Response({
                'message': 'File returned successfully. File room operators have been notified.',
                'record': RecordSerializer(record).data
            })
        except Record.DoesNotExist:
            return Response({'error': 'Record not found'}, status=404)

class ConfirmArrivalView(APIView):
    """
    Confirm file arrival in file room
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, record_id):
        try:
            record = Record.objects.get(id=record_id, status__in=['PENDING_RETURN', 'REJECTED'])
            
            # Check if user is file room operator or admin
            if not (request.user.is_staff or request.user.groups.filter(name='File Tracker').exists()):
                return Response({
                    'error': 'Only file room operators can confirm file arrival'
                }, status=403)
            
            record.status = 'IN_FILE_ROOM'
            record.current_department = None
            record.current_editor = None
            record.save()
            
            log_audit(request, "CONFIRMED_ARRIVAL", 
                     f"Confirmed arrival of record {record.UPIN} in file room")
            
            # Create notification for the editor who returned/rejected the file
            if record.returned_at:
                # Find the editor who returned/rejected this file (from audit logs)
                action_filter = 'RETURNED' if record.status == 'PENDING_RETURN' else 'REJECTED'
                return_audit = AuditLog.objects.filter(
                    action=action_filter,
                    details__icontains=f"record {record.UPIN}",
                    timestamp__gte=record.returned_at - timedelta(minutes=5)
                ).first()
                
                if return_audit:
                    try:
                        editor_user = get_user_model().objects.get(username=return_audit.user)
                        if editor_user != request.user:
                            Notification.objects.create(
                                recipient=editor_user,
                                notification_type='file_arrival_confirmed',
                                title=f'File Arrival Confirmed: {record.UPIN}',
                                message=f'File {record.UPIN} has been confirmed as received in the file room by {request.user.get_full_name()}',
                                sender=request.user,
                                record=record
                            )
                    except get_user_model().DoesNotExist:
                        pass
            
            return Response({
                'message': 'File arrival confirmed successfully',
                'record': RecordSerializer(record).data
            })
            
        except Record.DoesNotExist:
            return Response({'error': 'Record not found'}, status=404)

# Dashboard Metrics Views
class DailyEditCountView(APIView):
    """
    Get daily edit count for dashboard
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        today = timezone.now().date()
        today_start = timezone.make_aware(timezone.datetime.combine(today, timezone.datetime.min.time()))
        today_end = timezone.make_aware(timezone.datetime.combine(today, timezone.datetime.max.time()))
        
        # Count workflow actions from audit logs for today
        workflow_actions = AuditLog.objects.filter(
            action__in=['ACCEPTED', 'RETURNED', 'REJECTED', 'CONFIRMED_ARRIVAL'],
            timestamp__range=(today_start, today_end)
        ).count()
        
        # Also count from record fields as backup
        accepted_today = Record.objects.filter(
            accepted_at__range=(today_start, today_end)
        ).count()
        
        returned_today = Record.objects.filter(
            returned_at__range=(today_start, today_end)
        ).count()
        
        total_edits = max(workflow_actions, accepted_today + returned_today)
        
        return Response({
            'accepted_today': accepted_today,
            'returned_today': returned_today,
            'workflow_actions_today': workflow_actions,
            'total_edits_today': total_edits
        })

class OverdueFilesView(APIView):
    """
    Get list of overdue files
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        overdue_records = Record.objects.filter(
            status__in=['DISPATCHED', 'WITH_EDITOR']
        ).filter(
            dispatched_at__lt=timezone.now() - timedelta(minutes=2)
        )
        
        serializer = RecordSerializer(overdue_records, many=True)
        return Response({
            'overdue_count': overdue_records.count(),
            'overdue_files': serializer.data
        })

# History Views for different user roles
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def workflow_history(request):
    """
    Get workflow history based on user role
    """
    user = request.user
    user_groups = [group.name for group in user.groups.all()]
    
    # Get records based on user role
    if 'File Tracker' in user_groups:
        # File room operators see files they've dispatched
        records = Record.objects.filter(
            status__in=['DISPATCHED', 'WITH_EDITOR', 'PENDING_RETURN', 'REJECTED', 'IN_FILE_ROOM']
        ).order_by('-dispatched_at')
    elif 'Editors' in user_groups:
        # Editors see files they've worked on
        records = Record.objects.filter(
            current_editor=user
        ).order_by('-accepted_at')
    elif 'Administrators' in user_groups or user.is_staff:
        # Admins see all workflow activity
        records = Record.objects.filter(
            status__in=['DISPATCHED', 'WITH_EDITOR', 'PENDING_RETURN', 'REJECTED', 'IN_FILE_ROOM']
        ).order_by('-dispatched_at')
    else:
        # Other users see limited history
        records = Record.objects.filter(
            status='IN_FILE_ROOM'
        ).order_by('-created_at')
    
    # Get audit logs for workflow actions
    workflow_audit_logs = AuditLog.objects.filter(
        action__in=['DISPATCHED', 'ACCEPTED', 'RETURNED', 'REJECTED', 'CONFIRMED_ARRIVAL']
    ).order_by('-timestamp')
    
    serializer = RecordSerializer(records, many=True)
    audit_serializer = AuditLogSerializer(workflow_audit_logs, many=True)
    
    return Response({
        'records': serializer.data,
        'audit_logs': audit_serializer.data,
        'user_role': user_groups[0] if user_groups else 'User'
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_workflow_history(request):
    """
    Get current user's workflow history
    """
    user = request.user
    
    # Get files the user has worked on
    worked_files = Record.objects.filter(
        current_editor=user
    ).order_by('-accepted_at')
    
    # Get audit logs for this user's actions
    user_audit_logs = AuditLog.objects.filter(
        user=user.username,
        action__in=['DISPATCHED', 'ACCEPTED', 'RETURNED', 'REJECTED', 'CONFIRMED_ARRIVAL']
    ).order_by('-timestamp')
    
    serializer = RecordSerializer(worked_files, many=True)
    audit_serializer = AuditLogSerializer(user_audit_logs, many=True)
    
    return Response({
        'worked_files': serializer.data,
        'audit_logs': audit_serializer.data
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def file_workflow_history(request, record_id):
    """
    Get complete workflow history for a specific file
    """
    try:
        record = Record.objects.get(id=record_id)
        
        # Get all audit logs for this record
        record_audit_logs = AuditLog.objects.filter(
            details__icontains=f"record {record.UPIN}"
        ).order_by('-timestamp')
        
        # Get department and editor history
        history_data = {
            'record': RecordSerializer(record).data,
            'audit_logs': AuditLogSerializer(record_audit_logs, many=True).data,
            'current_status': record.status,
            'current_department': record.current_department.name if record.current_department else None,
            'current_editor': record.current_editor.username if record.current_editor else None,
            'dispatched_at': record.dispatched_at,
            'accepted_at': record.accepted_at,
            'returned_at': record.returned_at
        }
        
        return Response(history_data)
        
    except Record.DoesNotExist:
        return Response({'error': 'Record not found'}, status=404)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def file_room_departments(request):
    """
    Get departments with their members for file room operators
    """
    # Check if user is a file room operator (File Tracker)
    if not request.user.groups.filter(name='File Tracker').exists():
        return Response({'error': 'Access denied. File room operators only.'}, status=403)
    
    departments = Department.objects.all()
    data = []
    
    for dept in departments:
        memberships = DepartmentMembership.objects.filter(department=dept)
        members = []
        for membership in memberships:
            members.append({
                'id': membership.user.id,
                'username': membership.user.username,
                'full_name': membership.user.get_full_name() or membership.user.username,
                'email': membership.user.email
            })
        
        data.append({
            'id': dept.id,
            'name': dept.name,
            'member_count': len(members),
            'members': members
        })
    
    return Response(data)

class RejectFileView(APIView):
    """
    Reject files by editors
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request, record_id):
        reason = request.data.get('reason', '').strip()
        if not reason:
            return Response({'error': 'Reason is required for rejection.'}, status=400)
        
        try:
            record = Record.objects.get(id=record_id, current_editor=request.user)
            
            if record.status != 'DISPATCHED':
                return Response({
                    'error': 'File is not in DISPATCHED status'
                }, status=400)
            
            record.status = 'REJECTED'
            record.returned_at = timezone.now()
            record.save()

            # Update the most recent checked_out RecordHolder
            holder = record.holders.filter(status='checked_out').order_by('-checked_out_at').first()
            if holder:
                original_reason = holder.reason
                combined_reason = f"CHECKOUT: {original_reason} | REJECT: {reason}"
                holder.status = 'returned'
                holder.checked_in_at = timezone.now()
                holder.reason = combined_reason
                holder.save()

            log_audit(
                request,
                "REJECTED",
                f"Rejected record {record.UPIN} | Reason: {reason}"
            )
            
            # Create notification for file room operators (File Tracker group)
            file_tracker_users = get_user_model().objects.filter(
                groups__name='File Tracker'
            )
            for user in file_tracker_users:
                if user != request.user:
                    Notification.objects.create(
                        recipient=user,
                        notification_type='file_reject',
                        title=f'File Rejected: {record.UPIN}',
                        message=f'File {record.UPIN} has been rejected by {request.user.get_full_name()}. Please confirm arrival.',
                        sender=request.user,
                        record=record
                    )
            
            # Also notify admins
            admin_users = get_user_model().objects.filter(is_staff=True)
            for admin in admin_users:
                if admin != request.user and admin not in file_tracker_users:
                    Notification.objects.create(
                        recipient=admin,
                        notification_type='file_reject',
                        title=f'File Rejected: {record.UPIN}',
                        message=f'File {record.UPIN} has been rejected by {request.user.get_full_name()}',
                        sender=request.user,
                        record=record
                    )
            
            return Response({
                'message': 'File rejected successfully. File room operators have been notified.',
                'record': RecordSerializer(record).data
            })
            
        except Record.DoesNotExist:
            return Response({'error': 'Record not found'}, status=404)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def annual_income_by_month(request):
    year = int(request.GET.get('year', datetime.now().year))
    def safe_float(val):
        try:
            return float(val)
        except (TypeError, ValueError):
            return 0.0

    records = Record.objects.filter(created_at__year=year)
    month_income = {i: 0.0 for i in range(1, 13)}
    for rec in records:
        month = rec.created_at.month if rec.created_at else None
        if not month:
            continue
        total = safe_float(rec.FirstAmount) + safe_float(rec.SecondAmount) + safe_float(rec.ThirdAmount)
        month_income[month] += total
    data = [
        {"month": calendar.month_name[m].lower(), "total_income": month_income[m]} for m in range(1, 13)
    ]
    return Response(data)
