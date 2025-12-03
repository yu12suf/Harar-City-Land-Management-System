# backend/accounts/serializers.py

from rest_framework import serializers
from django.contrib.auth.models import User, Group
from django.contrib.auth.password_validation import validate_password
from rest_framework.validators import UniqueValidator
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import UserProfile

class GroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = Group
        fields = ('id', 'name')

class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for user profile updates (display name and profile picture only).
    Username is read-only to maintain audit integrity.
    """
    username = serializers.CharField(read_only=True, source='user.username')
    email = serializers.EmailField(read_only=True, source='user.email')
    first_name = serializers.CharField(source='user.first_name', max_length=30, required=False, allow_blank=True)
    last_name = serializers.CharField(source='user.last_name', max_length=30, required=False, allow_blank=True)
    display_name = serializers.CharField(read_only=True, source='user.profile.display_name')
    profile_picture = serializers.ImageField(required=False, allow_null=True)
    
    class Meta:
        model = UserProfile
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'display_name', 'profile_picture', 'created_at', 'updated_at')
        read_only_fields = ('id', 'username', 'email', 'display_name', 'created_at', 'updated_at')
    
    def to_representation(self, instance):
        """
        Override to_representation to return full URL for profile_picture.
        """
        data = super().to_representation(instance)
        if instance.profile_picture:
            request = self.context.get('request')
            if request:
                data['profile_picture'] = request.build_absolute_uri(instance.profile_picture.url)
            else:
                data['profile_picture'] = instance.profile_picture.url
        return data
    
    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        if 'first_name' in user_data:
            instance.user.first_name = user_data['first_name']
        if 'last_name' in user_data:
            instance.user.last_name = user_data['last_name']
        instance.user.save()
        
        # Handle profile_picture field directly from validated_data
        if 'profile_picture' in validated_data:
            print(f"Setting profile picture: {validated_data['profile_picture']}")  # Debug log
            instance.profile_picture = validated_data['profile_picture']
        
        # Handle any other profile fields
        for attr, value in validated_data.items():
            if attr != 'profile_picture':
                setattr(instance, attr, value)
        
        instance.save()
        return instance

class UserProfilePictureSerializer(serializers.ModelSerializer):
    """
    Serializer specifically for profile picture updates.
    """
    class Meta:
        model = UserProfile
        fields = ('profile_picture',)
    
    def validate_profile_picture(self, value):
        """
        Validate profile picture file size and type.
        """
        if value:
            # Check file size (5MB limit)
            if value.size > 5 * 1024 * 1024:
                raise serializers.ValidationError("Profile picture file size cannot exceed 5MB.")
            
            # Check file type
            allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']
            if value.content_type not in allowed_types:
                raise serializers.ValidationError("Only JPG, PNG, and GIF files are allowed for profile pictures.")
        
        return value

class UserSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(
        required=True,
        validators=[UniqueValidator(queryset=User.objects.all(), message="A user with that email already exists.")]
    )
    username = serializers.CharField(
        validators=[UniqueValidator(queryset=User.objects.all(), message="A user with that username already exists.")]
    )
    # Make password write-only and not required for updates (but required for creation)
    password = serializers.CharField(write_only=True, required=False, validators=[validate_password])

    # --- FIX START ---
    # Change to SlugRelatedField to return/accept group names
    groups = serializers.SlugRelatedField(
        many=True,
        read_only=False, # This allows it to be writable
        slug_field='name', # Use the 'name' field of the Group model for serialization/deserialization
        queryset=Group.objects.all(), # Provide queryset for validation
        required=False # Groups are optional
    )
    # --- FIX END ---

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'first_name', 'last_name', 'is_staff', 'is_active', 'is_superuser', 'date_joined', 'last_login', 'groups')
        read_only_fields = ('date_joined', 'last_login')

    def create(self, validated_data):
        # Pop password and groups data
        password = validated_data.pop('password', None)
        groups_data = validated_data.pop('groups', []) # This will be a list of Group instances due to SlugRelatedField

        user = User.objects.create(**validated_data) # Create user with remaining validated data
        if password:
            user.set_password(password) # Hash and set the password
        user.save()
        user.groups.set(groups_data) # Assign Group instances
        return user

    def update(self, instance, validated_data):
        # Pop password and groups data
        password = validated_data.pop('password', None)
        groups_data = validated_data.pop('groups', None) # This will be a list of Group instances

        # Update fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if password: # Only set password if provided
            instance.set_password(password)

        if groups_data is not None: # Only update groups if provided in the payload
            instance.groups.set(groups_data)

        instance.save()
        return instance

class UserLoginSerializer(serializers.Serializer):
    username = serializers.CharField(required=True)
    password = serializers.CharField(required=True, write_only=True)

class UserRoleSerializer(serializers.Serializer):
    group_name = serializers.CharField(max_length=100)

class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Add user's group names to the token
        token['groups'] = list(user.groups.values_list('name', flat=True))
        return token