import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, ArrowLeft, CreditCard, Check, Shield, X, Trash2 } from 'lucide-react-native';
import AppText from '@/components/AppText';
import { COLORS, SPACING, BORDERS, SHADOWS } from '@/lib/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PAYMENT_STORAGE_KEY = 'payment_methods';

const DEFAULT_PAYMENTS = [
  { id: '1', type: 'master', name: 'Mastercard', last4: '5678', expiry: '12/28', isDefault: true },
  { id: '2', type: 'upi', name: 'UPI', upiId: 'stark@upi', expiry: '', isDefault: false },
];

export default function PaymentScreen() {
  const router = useRouter();
  const [payments, setPayments] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formMethod, setFormMethod] = useState<'card' | 'upi'>('card');
  const [formCardType, setFormCardType] = useState('visa');
  const [formHolderName, setFormHolderName] = useState('');
  const [formCardNumber, setFormCardNumber] = useState('');
  const [formExpiry, setFormExpiry] = useState('');
  const [formCvv, setFormCvv] = useState('');
  const [formUpiId, setFormUpiId] = useState('');
  const [formIsDefault, setFormIsDefault] = useState(false);

  const loadPayments = async () => {
    try {
      const stored = await AsyncStorage.getItem(PAYMENT_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setPayments(parsed);
        const def = parsed.find((p: any) => p.isDefault);
        if (def) setSelectedId(def.id);
      } else {
        await AsyncStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(DEFAULT_PAYMENTS));
        setPayments(DEFAULT_PAYMENTS);
        const def = DEFAULT_PAYMENTS.find((p: any) => p.isDefault);
        if (def) setSelectedId(def.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const savePaymentsToStorage = async (list: any[]) => {
    try {
      await AsyncStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(list));
      setPayments(list);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleDefault = (id: string) => {
    setSelectedId(id);
    const updated = payments.map((p) => ({
      ...p,
      isDefault: p.id === id,
    }));
    savePaymentsToStorage(updated);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Remove Payment Method', 'Are you sure you want to remove this payment method?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          const toDelete = payments.find((p) => p.id === id);
          let updated = payments.filter((p) => p.id !== id);
          if (toDelete?.isDefault && updated.length > 0) {
            updated[0].isDefault = true;
            setSelectedId(updated[0].id);
          } else if (selectedId === id) {
            setSelectedId(null);
          }
          savePaymentsToStorage(updated);
        },
      },
    ]);
  };

  const handleOpenAdd = () => {
    setFormMethod('card');
    setFormCardType('visa');
    setFormHolderName('');
    setFormCardNumber('');
    setFormExpiry('');
    setFormCvv('');
    setFormUpiId('');
    setFormIsDefault(false);
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (formMethod === 'card') {
      if (!formHolderName.trim() || !formCardNumber.trim() || !formExpiry.trim() || !formCvv.trim()) {
        Alert.alert('Validation Error', 'Please fill in all card details.');
        return;
      }
      const cleanNum = formCardNumber.replace(/\s+/g, '');
      if (cleanNum.length < 12 || cleanNum.length > 19) {
        Alert.alert('Validation Error', 'Enter a valid card number.');
        return;
      }
    } else {
      if (!formUpiId.trim() || !formUpiId.includes('@')) {
        Alert.alert('Validation Error', 'Enter a valid UPI ID (e.g. name@bank).');
        return;
      }
    }

    let updated = [...payments];
    if (formIsDefault) {
      updated = updated.map((p) => ({ ...p, isDefault: false }));
    }

    const last4 = formMethod === 'card' 
      ? formCardNumber.replace(/\s+/g, '').slice(-4) 
      : '';

    const newPayment = {
      id: String(Date.now()),
      type: formMethod === 'card' ? formCardType : 'upi',
      name: formMethod === 'card' ? (formCardType === 'master' ? 'Mastercard' : 'Visa') : 'UPI',
      last4,
      upiId: formMethod === 'upi' ? formUpiId.trim().toLowerCase() : '',
      expiry: formMethod === 'card' ? formExpiry.trim() : '',
      isDefault: updated.length === 0 ? true : formIsDefault,
    };

    updated.push(newPayment);
    const currentDefault = updated.find((p) => p.isDefault);
    if (currentDefault) setSelectedId(currentDefault.id);

    savePaymentsToStorage(updated);
    setIsModalOpen(false);
    Alert.alert('Success', 'Payment method added successfully.');
  };

  const renderPaymentCard = (payment: any) => (
    <TouchableOpacity
      key={payment.id}
      style={[
        styles.card,
        selectedId === payment.id && styles.selectedCard,
      ]}
      onPress={() => toggleDefault(payment.id)}
    >
      <View style={styles.cardHeader}>
        <CreditCard size={28} color={COLORS.primary.DEFAULT} />
        {selectedId === payment.id && <Check size={24} color={COLORS.success.DEFAULT} />}
      </View>
      
      <View style={styles.cardDetails}>
        <AppText variant="lg" weight="bold">
          {payment.type === 'upi' ? 'UPI Address' : payment.name}
        </AppText>
        {payment.type === 'upi' ? (
          <AppText variant="sm" color={COLORS.neutral[600]}>
            {payment.upiId}
          </AppText>
        ) : (
          <AppText variant="sm" color={COLORS.neutral[600]}>
            •••• •••• •••• {payment.last4}
          </AppText>
        )}
        <AppText variant="xs" color={COLORS.neutral[500]} style={{ marginTop: 4 }}>
          {payment.type !== 'upi' && `Expires ${payment.expiry} • `}Default {selectedId === payment.id && '(Selected)'}
        </AppText>
      </View>

      <TouchableOpacity 
        style={styles.deleteBtn}
        onPress={() => handleDelete(payment.id)}
      >
        <Trash2 size={18} color={COLORS.neutral[500]} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['rgba(255,255,255,0.95)', 'rgba(248,250,252,0.9)']} style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={24} color={COLORS.neutral[900]} />
        </TouchableOpacity>
        <AppText variant="xl" weight="bold">Payment Methods</AppText>
        <View style={{ width: 44 }} />
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {payments.map(renderPaymentCard)}
        
        <View style={styles.securityCard}>
          <Shield size={24} color={COLORS.success.DEFAULT} />
          <AppText variant="sm" style={styles.securityText}>
            Your payments are protected with encryption.
          </AppText>
        </View>
      </ScrollView>

      <TouchableOpacity style={styles.fab} activeOpacity={0.8} onPress={handleOpenAdd}>
        <Plus size={24} color={COLORS.neutral[0]} />
      </TouchableOpacity>

      {/* ── Add Payment Method Modal ── */}
      <Modal visible={isModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboardAvoid}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <AppText variant="lg" weight="bold">
                  Add Payment Method
                </AppText>
                <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                  <X size={24} color={COLORS.neutral[900]} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
                {/* Method selector */}
                <View style={styles.selectorTabs}>
                  <TouchableOpacity
                    style={[styles.tabBtn, formMethod === 'card' && styles.tabBtnActive]}
                    onPress={() => setFormMethod('card')}
                  >
                    <AppText variant="sm" weight="semibold" color={formMethod === 'card' ? COLORS.neutral[0] : COLORS.neutral[900]}>
                      Card
                    </AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.tabBtn, formMethod === 'upi' && styles.tabBtnActive]}
                    onPress={() => setFormMethod('upi')}
                  >
                    <AppText variant="sm" weight="semibold" color={formMethod === 'upi' ? COLORS.neutral[0] : COLORS.neutral[900]}>
                      UPI ID
                    </AppText>
                  </TouchableOpacity>
                </View>

                {formMethod === 'card' ? (
                  <View>
                    <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                      Card Type
                    </AppText>
                    <View style={styles.typeSelectorRow}>
                      {['visa', 'master'].map((ct) => (
                        <TouchableOpacity
                          key={ct}
                          style={[
                            styles.typeSelBtn,
                            formCardType === ct && styles.typeSelBtnActive,
                          ]}
                          onPress={() => setFormCardType(ct)}
                        >
                          <AppText
                            variant="sm"
                            weight="semibold"
                            color={formCardType === ct ? COLORS.neutral[0] : COLORS.neutral[900]}
                          >
                            {ct === 'visa' ? 'Visa' : 'Mastercard'}
                          </AppText>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                      Cardholder Name
                    </AppText>
                    <TextInput
                      value={formHolderName}
                      onChangeText={setFormHolderName}
                      placeholder="e.g. Stark"
                      placeholderTextColor={COLORS.neutral[400]}
                      style={styles.textInput}
                    />

                    <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                      Card Number
                    </AppText>
                    <TextInput
                      value={formCardNumber}
                      onChangeText={(val) => {
                        const clean = val.replace(/\D/g, '');
                        const formatted = clean.match(/.{1,4}/g)?.join(' ') || clean;
                        setFormCardNumber(formatted.slice(0, 19));
                      }}
                      placeholder="1234 5678 1234 5678"
                      placeholderTextColor={COLORS.neutral[400]}
                      keyboardType="numeric"
                      style={styles.textInput}
                    />

                    <View style={{ flexDirection: 'row', gap: SPACING.md }}>
                      <View style={{ flex: 1 }}>
                        <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                          Expiry (MM/YY)
                        </AppText>
                        <TextInput
                          value={formExpiry}
                          onChangeText={(val) => {
                            const clean = val.replace(/\D/g, '');
                            let formatted = clean;
                            if (clean.length > 2) {
                              formatted = clean.slice(0, 2) + '/' + clean.slice(2, 4);
                            }
                            setFormExpiry(formatted.slice(0, 5));
                          }}
                          placeholder="12/28"
                          placeholderTextColor={COLORS.neutral[400]}
                          keyboardType="numeric"
                          style={styles.textInput}
                        />
                      </View>

                      <View style={{ flex: 1 }}>
                        <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                          CVV
                        </AppText>
                        <TextInput
                          value={formCvv}
                          onChangeText={(val) => setFormCvv(val.replace(/\D/g, '').slice(0, 4))}
                          placeholder="123"
                          placeholderTextColor={COLORS.neutral[400]}
                          keyboardType="numeric"
                          secureTextEntry
                          style={styles.textInput}
                        />
                      </View>
                    </View>
                  </View>
                ) : (
                  <View>
                    <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                      UPI ID / VPA Address
                    </AppText>
                    <TextInput
                      value={formUpiId}
                      onChangeText={setFormUpiId}
                      placeholder="e.g. stark@upi"
                      placeholderTextColor={COLORS.neutral[400]}
                      autoCapitalize="none"
                      style={styles.textInput}
                    />
                  </View>
                )}

                <View style={styles.switchRow}>
                  <AppText variant="sm" weight="semibold">
                    Set as Default Payment Method
                  </AppText>
                  <Switch
                    value={formIsDefault}
                    onValueChange={setFormIsDefault}
                    trackColor={{ false: '#CBD5E1', true: COLORS.primary.DEFAULT }}
                  />
                </View>

                <TouchableOpacity style={styles.saveBtn} activeOpacity={0.8} onPress={handleSave}>
                  <AppText variant="md" weight="bold" color={COLORS.neutral[0]}>
                    Save Payment Method
                  </AppText>
                </TouchableOpacity>

                <View style={{ height: 40 }} />
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.neutral[0],
    ...SHADOWS.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.03)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 120,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[0],
    borderRadius: BORDERS.radius.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  selectedCard: {
    borderColor: COLORS.primary.DEFAULT,
    borderWidth: 2,
    ...SHADOWS.md,
  },
  cardHeader: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  cardDetails: {
    flex: 1,
  },
  deleteBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderRadius: BORDERS.radius.lg,
    padding: SPACING.lg,
    marginTop: SPACING.md,
  },
  securityText: {
    color: COLORS.success.DEFAULT,
    flex: 1,
  },
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.lg,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalKeyboardAvoid: {
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.neutral[0],
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: SPACING.xl,
    maxHeight: '90%',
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
  modalForm: {
    width: '100%',
  },
  selectorTabs: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDERS.radius.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary.DEFAULT,
    borderColor: COLORS.primary.DEFAULT,
  },
  inputLabel: {
    marginBottom: SPACING.xs,
    color: COLORS.neutral[700],
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  typeSelBtn: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDERS.radius.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
  },
  typeSelBtnActive: {
    backgroundColor: COLORS.primary.DEFAULT,
    borderColor: COLORS.primary.DEFAULT,
  },
  textInput: {
    height: 52,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDERS.radius.lg,
    paddingHorizontal: SPACING.md,
    color: COLORS.neutral[900],
    fontSize: 15,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.neutral[50],
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  saveBtn: {
    height: 54,
    backgroundColor: COLORS.primary.DEFAULT,
    borderRadius: BORDERS.radius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },
});
