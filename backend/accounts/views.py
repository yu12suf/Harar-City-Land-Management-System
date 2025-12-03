# backend/accounts/views.py

from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User, Group
from django.contrib.auth import authenticate, login, logout
from rest_framework_simplejwt.views import TokenObtainPairView, TokenBlacklistView
from core.views import log_audit
from django.contrib.auth import get_user_model
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404

# Import the new GroupSerializer
from .serializers import UserSerializer, UserLoginSerializer, UserRoleSerializer, GroupSerializer, MyTokenObtainPairSerializer, UserProfileSerializer, UserProfilePictureSerializer
from .models import UserProfile

class UserRegistrationView(generics.CreateAPIView):
    """
    API endpoint for user registration.
    Allows creating new user accounts.
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [] # No authentication required for registration

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({
            "message": "User registered successfully.",
            "user_id": user.id,
            "username": user.username
        }, status=status.HTTP_201_CREATED)

class UserLoginView(APIView):
    """
    API endpoint for user login.
    Returns JWT access and refresh tokens upon successful authentication.
    """
    permission_classes = [] # No authentication required for login

    def post(self, request, *args, **kwargs):
        serializer = UserLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        username = serializer.validated_data['username']
        password = serializer.validated_data['password']

        user = authenticate(request, username=username, password=password)

        if user is not None:
            refresh = RefreshToken.for_user(user)
            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user_id': user.id,
                'username': user.username,
                'is_staff': user.is_staff,
                'is_superuser': user.is_superuser,
                'email': user.email,
            }, status=status.HTTP_200_OK)
        else:
            return Response({"detail": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)

class UserLogoutView(APIView):
    """
    API endpoint for user logout.
    Blacklists the refresh token, effectively logging out the user.
    Requires authentication.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        username = str(request.user)
        role = request.user.groups.first().name if request.user.is_authenticated and request.user.groups.exists() else "User"
        try:
            refresh_token = request.data["refresh_token"]
            token = RefreshToken(refresh_token)
            token.blacklist()
            log_audit(request, "LOGOUT", f"User {username} logged out.", username=username, role=role)
            return Response({"detail": "Successfully logged out."}, status=status.HTTP_205_RESET_CONTENT)
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

class UserProfileView(APIView):
    """
    API endpoint for user profile management.
    Allows users to view and update their profile (display name and profile picture).
    Username is read-only to maintain audit integrity.
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request):
        """
        Get the current user's profile information.
        """
        try:
            profile = request.user.profile
            serializer = UserProfileSerializer(profile, context={'request': request})
            data = serializer.data
            print(f"GET Profile Response: {data}")  # Debug log
            return Response(data, status=status.HTTP_200_OK)
        except UserProfile.DoesNotExist:
            # Create profile if it doesn't exist (shouldn't happen with signals, but just in case)
            profile = UserProfile.objects.create(user=request.user)
            serializer = UserProfileSerializer(profile, context={'request': request})
            data = serializer.data
            print(f"GET Profile Response (new): {data}")  # Debug log
            return Response(data, status=status.HTTP_200_OK)

    def put(self, request):
        """
        Update the current user's profile (display name and profile picture).
        """
        print(f"PUT Profile Request Data: {request.data}")  # Debug log
        print(f"PUT Profile Request Files: {request.FILES}")  # Debug log
        
        try:
            profile = request.user.profile
        except UserProfile.DoesNotExist:
            profile = UserProfile.objects.create(user=request.user)

        print(f"Before serializer - Profile has picture: {bool(profile.profile_picture)}")  # Debug log
        
        serializer = UserProfileSerializer(profile, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            print(f"Serializer is valid. Validated data: {serializer.validated_data}")  # Debug log
            updated_profile = serializer.save()
            
            # Debug: Check if profile picture was saved
            print(f"After save - Profile has picture: {bool(updated_profile.profile_picture)}")  # Debug log
            if updated_profile.profile_picture:
                print(f"Profile picture saved: {updated_profile.profile_picture}")
                print(f"Profile picture URL: {updated_profile.profile_picture.url}")
            else:
                print("No profile picture in updated profile")
            
            # Log the profile update for audit purposes
            log_audit(
                request, 
                "PROFILE_UPDATED", 
                f"User {request.user.username} updated their profile (display name: {updated_profile.display_name})",
                username=str(request.user),
                role=request.user.groups.first().name if request.user.groups.exists() else "User"
            )
            
            response_data = serializer.data
            print(f"PUT Profile Response: {response_data}")  # Debug log
            return Response(response_data, status=status.HTTP_200_OK)
        else:
            print(f"Serializer errors: {serializer.errors}")  # Debug log
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class UserProfilePictureView(APIView):
    """
    API endpoint specifically for profile picture updates.
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        """
        Update only the profile picture.
        """
        try:
            profile = request.user.profile
        except UserProfile.DoesNotExist:
            profile = UserProfile.objects.create(user=request.user)

        serializer = UserProfilePictureSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            updated_profile = serializer.save()
            
            # Log the profile picture update
            log_audit(
                request, 
                "PROFILE_PICTURE_UPDATED", 
                f"User {request.user.username} updated their profile picture",
                username=str(request.user),
                role=request.user.groups.first().name if request.user.groups.exists() else "User"
            )
            
            return Response({
                "message": "Profile picture updated successfully.",
                "profile_picture_url": request.build_absolute_uri(updated_profile.profile_picture.url) if updated_profile.profile_picture else None
            }, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request):
        """
        Remove the profile picture.
        """
        try:
            profile = request.user.profile
        except UserProfile.DoesNotExist:
            return Response({"detail": "Profile not found."}, status=status.HTTP_404_NOT_FOUND)

        if profile.profile_picture:
            # Delete the file from storage
            profile.profile_picture.delete(save=False)
            profile.profile_picture = None
            profile.save()
            
            # Log the profile picture removal
            log_audit(
                request, 
                "PROFILE_PICTURE_REMOVED", 
                f"User {request.user.username} removed their profile picture",
                username=str(request.user),
                role=request.user.groups.first().name if request.user.groups.exists() else "User"
            )
            
            return Response({"message": "Profile picture removed successfully."}, status=status.HTTP_200_OK)
        else:
            return Response({"detail": "No profile picture to remove."}, status=status.HTTP_400_BAD_REQUEST)

class UserListCreateView(generics.ListCreateAPIView):
    """
    API endpoint for listing all users and creating new users.
    Only accessible by admin users.
    """
    queryset = User.objects.all().order_by('username')
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]

class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    API endpoint for retrieving, updating, or deleting a single user.
    Only accessible by admin users.
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]
    lookup_field = 'pk'

class UserRoleManagementView(APIView):
    """
    API endpoint for managing user roles (groups).
    Only accessible by admin users.
    """
    permission_classes = [IsAdminUser]

    def post(self, request, pk, *args, **kwargs):
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = UserRoleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        group_name = serializer.validated_data['group_name']
        action = serializer.validated_data['action']

        try:
            group = Group.objects.get(name=group_name)
        except Group.DoesNotExist:
            return Response({"detail": f"Group '{group_name}' not found."}, status=status.HTTP_404_NOT_FOUND)

        if action == 'add':
            if group not in user.groups.all(): # Prevent adding same group multiple times
                user.groups.add(group)
                message = f"User '{user.username}' added to group '{group_name}'."
            else:
                message = f"User '{user.username}' is already in group '{group_name}'."
        elif action == 'remove':
            if group in user.groups.all(): # Prevent removing non-existent group
                user.groups.remove(group)
                message = f"User '{user.username}' removed from group '{group_name}'."
            else:
                message = f"User '{user.username}' is not in group '{group_name}'."
        else:
            message = "Invalid action."
            return Response({"detail": message}, status=status.HTTP_400_BAD_REQUEST)

        return Response({"detail": message}, status=status.HTTP_200_OK)

class GroupListView(generics.ListAPIView):
    """
    API endpoint for listing all available groups.
    Accessible by admin users.
    """
    queryset = Group.objects.all().order_by('name')
    serializer_class = GroupSerializer # Use the new GroupSerializer
    permission_classes = [IsAdminUser]

class MyTokenObtainPairView(TokenObtainPairView):
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            username = request.data.get("username")
            User = get_user_model()
            user_obj = User.objects.filter(username=username).first()
            role = user_obj.groups.first().name if user_obj and user_obj.groups.exists() else "User"
            log_audit(request, "LOGIN", f"User {username} logged in.", username=username, role=role)
        return response

class MyTokenBlacklistView(TokenBlacklistView):
    def post(self, request, *args, **kwargs):
        username = str(request.user)
        role = request.user.groups.first().name if request.user.is_authenticated and request.user.groups.exists() else "User"
        response = super().post(request, *args, **kwargs)
        if response.status_code in [200, 205]:
            log_audit(request, "LOGOUT", f"User {username} logged out.", username=username, role=role)
        return response
