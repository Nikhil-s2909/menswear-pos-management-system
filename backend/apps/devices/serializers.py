from rest_framework import serializers
from .models import Device

class DeviceSerializer(serializers.ModelSerializer):
    user_username = serializers.ReadOnlyField(source='user.username')

    class Meta:
        model = Device
        fields = '__all__'
        read_only_fields = ('id', 'registered_at', 'last_active')
