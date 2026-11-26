import { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, MapPin, CreditCard, ShieldCheck, Check, X, Plus } from 'lucide-react-native';
import AppText from '@/components/AppText';
import AppButton from '@/components/AppButton';
import { useCart } from '@/context/CartContext';
import { COLORS, SPACING, BORDERS, SHADOWS } from '@/lib/theme';
import { orderApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function CheckoutScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { cart, totalPrice, clearCart, refreshCart } = useCart();
  const { isAuthenticated } = useAuth();
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Saved Data States
  const [addresses, setAddresses] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<any>(null);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);

  // Modals visibility
  const [addressModalVisible, setAddressModalVisible] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);

  const subtotal = totalPrice;
  const shipping = 0;
  const tax = totalPrice * 0.08;
  const total = subtotal + shipping + tax;

  const loadSavedData = async () => {
    try {
      const addrStored = await AsyncStorage.getItem('addresses');
      if (addrStored) {
        const parsed = JSON.parse(addrStored);
        setAddresses(parsed);
        const def = parsed.find((a: any) => a.isDefault) || parsed[0];
        setSelectedAddress(def || null);
      } else {
        setSelectedAddress(null);
      }

      const payStored = await AsyncStorage.getItem('payment_methods');
      if (payStored) {
        const parsed = JSON.parse(payStored);
        setPayments(parsed);
        const def = parsed.find((p: any) => p.isDefault) || parsed[0];
        setSelectedPayment(def || null);
      } else {
        setSelectedPayment(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Reload data when screen gains focus (e.g. returning from manage screens)
  useEffect(() => {
    loadSavedData();
    const unsubscribe = navigation.addListener('focus', () => {
      loadSavedData();
    });
    return unsubscribe;
  }, [navigation]);

  const handlePlaceOrder = async () => {
    if (cart.length === 0) {
      return;
    }

    if (!selectedAddress) {
      Alert.alert('Missing Address', 'Please select or add a shipping address.');
      return;
    }

    if (!selectedPayment) {
      Alert.alert('Missing Payment Method', 'Please select or add a payment method.');
      return;
    }

    if (!isAuthenticated) {
      const orderId = Math.random().toString(36).slice(2, 11).toUpperCase();
      await clearCart();
      router.replace(`/order-confirmation/${orderId}`);
      return;
    }

    try {
      setIsSubmitting(true);
      const order = await orderApi.createOrder({
        shipping_fee: shipping,
        items: cart.map((item) => ({
          product_id: item.productId,
          product_variant_id: item.productVariantId,
          quantity: item.quantity,
        })),
      });
      await refreshCart();
      router.replace({
        pathname: '/order-confirmation/[id]',
        params: {
          id: order.id,
          orderNumber: order.order_number,
        },
      });
    } catch (error) {
      Alert.alert(
        'Order failed',
        error instanceof Error ? error.message : 'Unable to place the order right now.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectAddress = (addr: any) => {
    setSelectedAddress(addr);
    setAddressModalVisible(false);
  };

  const selectPayment = (pay: any) => {
    setSelectedPayment(pay);
    setPaymentModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color={COLORS.neutral[900]} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">Checkout</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        
        {/* Shipping & Payment Options Selector */}
        <View style={styles.section}>
          {/* Shipping address card */}
          <TouchableOpacity 
            style={[styles.infoCard, !selectedAddress && styles.cardWarning]} 
            activeOpacity={0.8}
            onPress={() => setAddressModalVisible(true)}
          >
            <View style={styles.cardIcon}>
              <MapPin size={22} color={selectedAddress ? COLORS.primary.DEFAULT : COLORS.error.DEFAULT} />
            </View>
            <View style={styles.cardContent}>
              <AppText variant="sm" weight="bold" color={selectedAddress ? COLORS.neutral[900] : COLORS.error.DEFAULT}>
                Shipping Address
              </AppText>
              {selectedAddress ? (
                <AppText variant="sm" color={COLORS.neutral[600]} style={{ marginTop: 2 }}>
                  {selectedAddress.name}, {selectedAddress.street}, {selectedAddress.city} {selectedAddress.zip}
                </AppText>
              ) : (
                <AppText variant="sm" color={COLORS.error.DEFAULT} style={{ marginTop: 2 }}>
                  No shipping address selected. Tap to add.
                </AppText>
              )}
            </View>
            <ChevronRight size={20} color={COLORS.neutral[400]} />
          </TouchableOpacity>

          {/* Payment Method card */}
          <TouchableOpacity 
            style={[styles.infoCard, !selectedPayment && styles.cardWarning]} 
            activeOpacity={0.8}
            onPress={() => setPaymentModalVisible(true)}
          >
            <View style={styles.cardIcon}>
              <CreditCard size={22} color={selectedPayment ? COLORS.primary.DEFAULT : COLORS.error.DEFAULT} />
            </View>
            <View style={styles.cardContent}>
              <AppText variant="sm" weight="bold" color={selectedPayment ? COLORS.neutral[900] : COLORS.error.DEFAULT}>
                Payment Method
              </AppText>
              {selectedPayment ? (
                <AppText variant="sm" color={COLORS.neutral[600]} style={{ marginTop: 2 }}>
                  {selectedPayment.type === 'upi' ? `UPI: ${selectedPayment.upiId}` : `${selectedPayment.name} ending in ${selectedPayment.last4}`}
                </AppText>
              ) : (
                <AppText variant="sm" color={COLORS.error.DEFAULT} style={{ marginTop: 2 }}>
                  No payment method selected. Tap to add.
                </AppText>
              )}
            </View>
            <ChevronRight size={20} color={COLORS.neutral[400]} />
          </TouchableOpacity>
        </View>

        {/* Order items review */}
        <View style={styles.section}>
          <AppText variant="lg" weight="bold" style={styles.sectionTitle}>Order Items</AppText>
          <View style={styles.orderCard}>
            {cart.map((item) => (
              <View key={item.id} style={styles.orderItem}>
                <Image source={{ uri: item.image_url }} style={styles.itemImage} resizeMode="contain" />
                <View style={styles.itemInfo}>
                  <AppText variant="sm" numberOfLines={2}>{item.name}</AppText>
                  <AppText variant="sm" weight="bold" style={{ marginTop: 4 }}>
                    ${item.price.toFixed(2)} x {item.quantity}
                  </AppText>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Price summary card */}
        <View style={styles.section}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <AppText variant="sm" color={COLORS.neutral[600]}>Items:</AppText>
              <AppText variant="sm">${subtotal.toFixed(2)}</AppText>
            </View>
            <View style={styles.summaryRow}>
              <AppText variant="sm" color={COLORS.neutral[600]}>Shipping:</AppText>
              <AppText variant="sm" color={COLORS.success.DEFAULT}>FREE</AppText>
            </View>
            <View style={styles.summaryRow}>
              <AppText variant="sm" color={COLORS.neutral[600]}>Tax:</AppText>
              <AppText variant="sm">${tax.toFixed(2)}</AppText>
            </View>
            <View style={styles.divider} />
            <View style={styles.totalRow}>
              <AppText variant="lg" weight="bold">Order Total:</AppText>
              <AppText variant="lg" weight="bold" color={COLORS.error.DEFAULT}>
                ${total.toFixed(2)}
              </AppText>
            </View>
          </View>
        </View>

        {/* Action button footer */}
        <View style={styles.footer}>
          <View style={styles.securityNote}>
            <ShieldCheck size={16} color={COLORS.neutral[500]} />
            <AppText variant="xs" color={COLORS.neutral[500]}>
              Secure payment encryption. Your data is safe.
            </AppText>
          </View>
          <AppButton
            title="Place Your Order"
            onPress={handlePlaceOrder}
            variant="primary"
            size="lg"
            fullWidth
            style={styles.orderBtn}
            loading={isSubmitting}
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Address Selector Modal ── */}
      <Modal visible={addressModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <AppText variant="lg" weight="bold">Choose Shipping Address</AppText>
              <TouchableOpacity onPress={() => setAddressModalVisible(false)}>
                <X size={24} color={COLORS.neutral[900]} />
              </TouchableOpacity>
            </View>

            {addresses.length === 0 ? (
              <View style={styles.modalEmptyState}>
                <MapPin size={48} color={COLORS.neutral[400]} style={{ marginBottom: SPACING.md }} />
                <AppText variant="md" weight="semibold" style={{ marginBottom: SPACING.sm }}>
                  No Addresses Found
                </AppText>
                <AppButton
                  title="Add Address"
                  variant="primary"
                  onPress={() => {
                    setAddressModalVisible(false);
                    router.push('/addresses');
                  }}
                />
              </View>
            ) : (
              <FlatList
                data={addresses}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.modalOptionCard,
                      selectedAddress?.id === item.id && styles.modalOptionCardActive,
                    ]}
                    onPress={() => selectAddress(item)}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <AppText variant="sm" weight="bold">{item.type}</AppText>
                        {item.isDefault && (
                          <View style={styles.defaultBadge}>
                            <AppText variant="xs" color={COLORS.primary.DEFAULT} weight="bold">Default</AppText>
                          </View>
                        )}
                      </View>
                      <AppText variant="sm" weight="semibold" color={COLORS.neutral[850]}>{item.name}</AppText>
                      <AppText variant="xs" color={COLORS.neutral[600]}>{item.street}</AppText>
                      <AppText variant="xs" color={COLORS.neutral[500]}>{item.city}, {item.zip}</AppText>
                    </View>
                    {selectedAddress?.id === item.id && <Check size={20} color={COLORS.primary.DEFAULT} />}
                  </TouchableOpacity>
                )}
                ListFooterComponent={
                  <TouchableOpacity
                    style={styles.modalManageBtn}
                    onPress={() => {
                      setAddressModalVisible(false);
                      router.push('/addresses');
                    }}
                  >
                    <Plus size={16} color={COLORS.primary.DEFAULT} />
                    <AppText variant="sm" weight="semibold" color={COLORS.primary.DEFAULT}>
                      Manage Addresses
                    </AppText>
                  </TouchableOpacity>
                }
              />
            )}
          </View>
        </View>
      </Modal>

      {/* ── Payment Method Selector Modal ── */}
      <Modal visible={paymentModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <AppText variant="lg" weight="bold">Choose Payment Method</AppText>
              <TouchableOpacity onPress={() => setPaymentModalVisible(false)}>
                <X size={24} color={COLORS.neutral[900]} />
              </TouchableOpacity>
            </View>

            {payments.length === 0 ? (
              <View style={styles.modalEmptyState}>
                <CreditCard size={48} color={COLORS.neutral[400]} style={{ marginBottom: SPACING.md }} />
                <AppText variant="md" weight="semibold" style={{ marginBottom: SPACING.sm }}>
                  No Payment Methods Found
                </AppText>
                <AppButton
                  title="Add Payment Method"
                  variant="primary"
                  onPress={() => {
                    setPaymentModalVisible(false);
                    router.push('/payment');
                  }}
                />
              </View>
            ) : (
              <FlatList
                data={payments}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.modalOptionCard,
                      selectedPayment?.id === item.id && styles.modalOptionCardActive,
                    ]}
                    onPress={() => selectPayment(item)}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <AppText variant="sm" weight="bold">
                          {item.type === 'upi' ? 'UPI Wallet' : item.name}
                        </AppText>
                        {item.isDefault && (
                          <View style={styles.defaultBadge}>
                            <AppText variant="xs" color={COLORS.primary.DEFAULT} weight="bold">Default</AppText>
                          </View>
                        )}
                      </View>
                      {item.type === 'upi' ? (
                        <AppText variant="sm" color={COLORS.neutral[700]}>{item.upiId}</AppText>
                      ) : (
                        <AppText variant="sm" color={COLORS.neutral[700]} style={{ fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' }}>
                          •••• •••• •••• {item.last4}
                        </AppText>
                      )}
                    </View>
                    {selectedPayment?.id === item.id && <Check size={20} color={COLORS.primary.DEFAULT} />}
                  </TouchableOpacity>
                )}
                ListFooterComponent={
                  <TouchableOpacity
                    style={styles.modalManageBtn}
                    onPress={() => {
                      setPaymentModalVisible(false);
                      router.push('/payment');
                    }}
                  >
                    <Plus size={16} color={COLORS.primary.DEFAULT} />
                    <AppText variant="sm" weight="semibold" color={COLORS.primary.DEFAULT}>
                      Manage Payment Methods
                    </AppText>
                  </TouchableOpacity>
                }
              />
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[200],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    backgroundColor: COLORS.neutral[0],
    ...SHADOWS.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.sm,
  },
  sectionTitle: {
    marginBottom: SPACING.sm,
    paddingLeft: SPACING.xs,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[0],
    padding: SPACING.lg,
    borderRadius: 16,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    ...SHADOWS.sm,
  },
  cardWarning: {
    borderColor: COLORS.error.light || 'rgba(239,68,68,0.3)',
    backgroundColor: 'rgba(239,68,68,0.02)',
  },
  cardIcon: {
    marginRight: SPACING.md,
  },
  cardContent: {
    flex: 1,
  },
  orderCard: {
    backgroundColor: COLORS.neutral[0],
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    gap: SPACING.md,
  },
  itemImage: {
    width: 54,
    height: 54,
    backgroundColor: COLORS.neutral[50],
    borderRadius: 8,
  },
  itemInfo: {
    flex: 1,
  },
  summaryCard: {
    backgroundColor: COLORS.neutral[0],
    borderRadius: 16,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    ...SHADOWS.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.neutral[200],
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footer: {
    padding: SPACING.lg,
    marginTop: SPACING.lg,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: SPACING.lg,
  },
  orderBtn: {
    backgroundColor: COLORS.accent.DEFAULT,
    borderRadius: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.neutral[0],
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: SPACING.xl,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[200],
    marginBottom: SPACING.lg,
  },
  modalEmptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  modalOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    marginBottom: SPACING.md,
    backgroundColor: COLORS.neutral[50],
  },
  modalOptionCardActive: {
    borderColor: COLORS.primary.DEFAULT,
    backgroundColor: COLORS.neutral[0],
    borderWidth: 2,
  },
  defaultBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: 'rgba(124,58,237,0.1)',
    borderRadius: 4,
  },
  modalManageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primary.DEFAULT,
    borderRadius: 16,
    borderStyle: 'dashed',
    marginTop: SPACING.md,
    marginBottom: 20,
  },
});
