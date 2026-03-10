from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CustomerViewSet, CustomerGoldLoanViewSet, GoldItemViewSet,
    SocietyMasterViewSet, SocietyGoldLoanViewSet, PaymentHistoryViewSet,
    AIFeaturesViewSet, CashDrawerViewSet, GoldPacketViewSet, DashboardViewSet, NewEntryViewSet,
    AuditLogViewSet, UserProfileViewSet
)

router = DefaultRouter()
router.register(r'customers', CustomerViewSet)
router.register(r'customer-loans', CustomerGoldLoanViewSet)
router.register(r'gold-items', GoldItemViewSet)
router.register(r'societies', SocietyMasterViewSet)
router.register(r'society-loans', SocietyGoldLoanViewSet)
router.register(r'payments', PaymentHistoryViewSet)
router.register(r'ai', AIFeaturesViewSet, basename='ai-features')
router.register(r'cash-drawer', CashDrawerViewSet, basename='cash-drawer')
router.register(r'vault', GoldPacketViewSet, basename='vault')
router.register(r'dashboard', DashboardViewSet, basename='dashboard')
router.register(r'new-entries', NewEntryViewSet, basename='new-entries')
router.register(r'audit-logs', AuditLogViewSet, basename='audit-logs')
router.register(r'user-profiles', UserProfileViewSet, basename='user-profiles')

urlpatterns = [
    path('', include(router.urls)),
]
