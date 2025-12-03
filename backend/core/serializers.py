from rest_framework import serializers
from .models import Record, RecordFile, AuditLog, RecordHolder, Notification, Department, DepartmentMembership

class DepartmentSerializer(serializers.ModelSerializer):
    member_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Department
        fields = '__all__'
    
    def get_member_count(self, obj):
        return obj.memberships.count()

class DepartmentMembershipSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_username = serializers.CharField(source='user.username', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    
    class Meta:
        model = DepartmentMembership
        fields = '__all__'

class RecordFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecordFile
        fields = '__all__'

class RecordSerializer(serializers.ModelSerializer):
    files = RecordFileSerializer(many=True, read_only=True)

    # Add computed fields for department and editor names
    current_department_name = serializers.SerializerMethodField()
    current_editor_name = serializers.SerializerMethodField()

    # Make these fields optional in the serializer to match the model's blank=True, null=True
    FolderNumber = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    Row = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    ShelfNumber = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    sortingNumber = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    class Meta:
        model = Record
        fields = '__all__'

    def get_current_department_name(self, obj):
        return obj.current_department.name if obj.current_department else None

    def get_current_editor_name(self, obj):
        if obj.current_editor:
            return obj.current_editor.get_full_name() or obj.current_editor.username
        return None

    def update(self, instance, validated_data):
        """
        Override update method to create detailed audit logs for field changes
        """
        # Store old values before updating
        old_values = {}
        for field in validated_data.keys():
            if hasattr(instance, field):
                old_values[field] = getattr(instance, field)
        
        # Update the instance
        updated_instance = super().update(instance, validated_data)
        
        # Create audit logs for changed fields
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            for field, new_value in validated_data.items():
                if field in old_values:
                    old_value = old_values[field]
                    if old_value != new_value:
                        # Format the values for logging
                        old_str = str(old_value) if old_value is not None else "None"
                        new_str = str(new_value) if new_value is not None else "None"
                        
                        # Create detailed audit log
                        from .views import log_audit
                        log_audit(
                            request,
                            "RECORD_UPDATED",
                            f"Updated {field} from '{old_str}' to '{new_str}' for record {instance.UPIN}",
                            username=str(request.user),
                            role=request.user.groups.first().name if request.user.groups.exists() else "User"
                        )
        
        return updated_instance

    def to_internal_value(self, data):
        # Create a new dict instead of copying QueryDict
        processed_data = {}

        # Handle both QueryDict and regular dict
        if hasattr(data, 'getlist'):
            # It's a QueryDict
            for key in data.keys():
                if key == 'files' or key.endswith('[]'):
                    # Skip file-related fields
                    continue
                value = data.get(key)
                if value == '' or value is None:
                    # Set default values for empty fields
                    if key in ['ExistingArchiveCode', 'PhoneNumber', 'NationalId', 'spaceSize',
                              'InvoiceNumber', 'FirstAmount', 'InvoiceNumber2', 'SecondAmount',
                              'InvoiceNumber3', 'ThirdAmount']:
                        processed_data[key] = "የለም"
                    else:
                        processed_data[key] = value
                else:
                    processed_data[key] = value
        else:
            # It's a regular dict
            for key, value in data.items():
                if key != 'files' and not key.endswith('[]'):
                    if value == '' or value is None:
                        # Set default values for empty fields
                        if key in ['ExistingArchiveCode', 'PhoneNumber', 'NationalId', 'spaceSize',
                                  'InvoiceNumber', 'FirstAmount', 'InvoiceNumber2', 'SecondAmount',
                                  'InvoiceNumber3', 'ThirdAmount']:
                            processed_data[key] = "የለም"
                        else:
                            processed_data[key] = value
                    else:
                        processed_data[key] = value

        # Auto-format 4-digit year to full date format
        date_fields = ['LastTaxPaymtDate', 'lastDatePayPropTax', 'EndLeasePayPeriod']
        for field in date_fields:
            val = processed_data.get(field)
            if val and str(val).strip() and len(str(val)) == 4 and str(val).isdigit():
                processed_data[field] = f"{val}-01-01"
            elif val == '' or val is None:
                # Set to None for empty values
                processed_data[field] = None

        # Convert "null" string to None for decimal fields
        decimal_fields = ['unpaidTaxDebt', 'unpaidPropTaxDebt', 'unpaidLeaseDebt']
        for field in decimal_fields:
            val = processed_data.get(field)
            if val == 'null' or val == '' or val is None:
                processed_data[field] = None

        # Handle NumberOfPages field
        numberOfPages = processed_data.get('NumberOfPages')
        if numberOfPages == '' or numberOfPages is None:
            processed_data['NumberOfPages'] = None
        elif numberOfPages and str(numberOfPages).isdigit():
            processed_data['NumberOfPages'] = int(numberOfPages)

        return super().to_internal_value(processed_data)


class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = '__all__'

class RecordHolderSerializer(serializers.ModelSerializer):
    user = serializers.SerializerMethodField()

    class Meta:
        model = RecordHolder
        fields = '__all__'

    def get_user(self, obj):
        if obj.user:
            return obj.user.get_full_name() or obj.user.username
        return None

class NotificationSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    record_upin = serializers.SerializerMethodField()
    
    class Meta:
        model = Notification
        fields = '__all__'
    
    def get_sender_name(self, obj):
        if obj.sender:
            return obj.sender.get_full_name() or obj.sender.username
        return "System"
    
    def get_record_upin(self, obj):
        if obj.record:
            return obj.record.UPIN
        return None
