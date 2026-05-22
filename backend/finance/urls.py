from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ShareViewSet, SubscriptionViewSet, GroceryContributionViewSet

router = DefaultRouter()
router.register(r'shares', ShareViewSet, basename='share')
router.register(r'subscriptions', SubscriptionViewSet, basename='subscription')
router.register(r'grocery', GroceryContributionViewSet, basename='grocery')

urlpatterns = [
    path('', include(router.urls)),
]
