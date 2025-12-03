from django.test import TestCase
from django.contrib.auth.models import User, Group
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status
from .models import Record, RecordHolder, Notification, AuditLog
from django.utils import timezone

class RecordHolderTests(APITestCase):
    def setUp(self):
        # Create test user
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass123',
            first_name='Test',
            last_name='User'
        )
        
        # Create test record
        self.record = Record.objects.create(
            UPIN='TEST123',
            PropertyOwnerName='Test Owner',
            ServiceOfEstate='Test Service',
            placeLevel='Test Level',
            possessionStatus='Test Status',
            kebele='Test Kebele',
            proofOfPossession='Test Proof',
            DebtRestriction='Test Restriction'
        )
        
        # Create admin group and add user
        self.admin_group = Group.objects.create(name='Administrators')
        self.user.groups.add(self.admin_group)
        
    def test_checkout_record(self):
        """Test checking out a record"""
        self.client.force_authenticate(user=self.user)
        
        data = {
            'department': 'Test Department',
            'reason': 'Testing checkout functionality'
        }
        
        response = self.client.post(
            reverse('record-checkout', kwargs={'upin': self.record.UPIN}),
            data
        )
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(RecordHolder.objects.count(), 1)
        
        holder = RecordHolder.objects.first()
        self.assertEqual(holder.record, self.record)
        self.assertEqual(holder.user, self.user)
        self.assertEqual(holder.status, 'checked_out')
        
    def test_return_record(self):
        """Test returning a record"""
        # First checkout the record
        holder = RecordHolder.objects.create(
            record=self.record,
            user=self.user,
            department='Test Department',
            reason='Test checkout',
            status='checked_out'
        )
        
        self.client.force_authenticate(user=self.user)
        
        data = {
            'reason': 'Testing return functionality'
        }
        
        response = self.client.post(
            reverse('record-return', kwargs={'upin': self.record.UPIN}),
            data
        )
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        holder.refresh_from_db()
        self.assertEqual(holder.status, 'returned')
        self.assertIsNotNone(holder.checked_in_at)

class NotificationTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass123'
        )
        
        self.record = Record.objects.create(
            UPIN='TEST123',
            PropertyOwnerName='Test Owner',
            ServiceOfEstate='Test Service',
            placeLevel='Test Level',
            possessionStatus='Test Status',
            kebele='Test Kebele',
            proofOfPossession='Test Proof',
            DebtRestriction='Test Restriction'
        )
        
    def test_get_notifications(self):
        """Test getting user notifications"""
        # Create a test notification
        Notification.objects.create(
            recipient=self.user,
            notification_type='file_checkout',
            title='Test Notification',
            message='This is a test notification'
        )
        
        self.client.force_authenticate(user=self.user)
        
        response = self.client.get(reverse('user-notifications'))
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)