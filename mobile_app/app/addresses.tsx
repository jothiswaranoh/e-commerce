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
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, ArrowLeft, MapPin, Edit2, Trash2, Check, X } from 'lucide-react-native';
import AppText from '@/components/AppText';
import { COLORS, SPACING, BORDERS, SHADOWS } from '@/lib/theme';
import { MOCK_ADDRESSES } from '@/lib/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ADDRESS_STORAGE_KEY = 'addresses';

export default function AddressesScreen() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formType, setFormType] = useState('Home');
  const [formName, setFormName] = useState('');
  const [formStreet, setFormStreet] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formZip, setFormZip] = useState('');
  const [formIsDefault, setFormIsDefault] = useState(false);

  // Load addresses from AsyncStorage
  const loadAddresses = async () => {
    try {
      const stored = await AsyncStorage.getItem(ADDRESS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setAddresses(parsed);
        const def = parsed.find((a: any) => a.isDefault);
        if (def) setSelectedId(def.id);
      } else {
        // First run: save mock addresses
        await AsyncStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(MOCK_ADDRESSES));
        setAddresses(MOCK_ADDRESSES);
        const def = MOCK_ADDRESSES.find((a: any) => a.isDefault);
        if (def) setSelectedId(def.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const saveAddressesToStorage = async (list: any[]) => {
    try {
      await AsyncStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(list));
      setAddresses(list);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Address', 'Are you sure you want to delete this address?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const toDelete = addresses.find((a) => a.id === id);
          let updated = addresses.filter((a) => a.id !== id);
          if (toDelete?.isDefault && updated.length > 0) {
            updated[0].isDefault = true;
            setSelectedId(updated[0].id);
          } else if (selectedId === id) {
            setSelectedId(null);
          }
          saveAddressesToStorage(updated);
        },
      },
    ]);
  };

  const toggleDefault = (id: string) => {
    setSelectedId(id);
    const updated = addresses.map((addr) => ({
      ...addr,
      isDefault: addr.id === id,
    }));
    saveAddressesToStorage(updated);
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormType('Home');
    setFormName('');
    setFormStreet('');
    setFormCity('');
    setFormZip('');
    setFormIsDefault(false);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (address: any) => {
    setEditingId(address.id);
    setFormType(address.type);
    setFormName(address.name);
    setFormStreet(address.street);
    setFormCity(address.city);
    setFormZip(address.zip);
    setFormIsDefault(address.isDefault || false);
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!formName.trim() || !formStreet.trim() || !formCity.trim() || !formZip.trim()) {
      Alert.alert('Validation Error', 'Please fill in all fields.');
      return;
    }

    let updated = [...addresses];
    if (formIsDefault) {
      updated = updated.map((a) => ({ ...a, isDefault: false }));
    }

    if (editingId) {
      // Edit
      updated = updated.map((addr) =>
        addr.id === editingId
          ? {
              ...addr,
              type: formType,
              name: formName.trim(),
              street: formStreet.trim(),
              city: formCity.trim(),
              zip: formZip.trim(),
              isDefault: formIsDefault,
            }
          : addr
      );
    } else {
      // Add
      const newAddress = {
        id: String(Date.now()),
        type: formType,
        name: formName.trim(),
        street: formStreet.trim(),
        city: formCity.trim(),
        zip: formZip.trim(),
        isDefault: updated.length === 0 ? true : formIsDefault,
      };
      updated.push(newAddress);
    }

    // Set default selection state
    const currentDefault = updated.find((a) => a.isDefault);
    if (currentDefault) setSelectedId(currentDefault.id);

    saveAddressesToStorage(updated);
    setIsModalOpen(false);
  };

  const renderAddressCard = (address: any) => (
    <TouchableOpacity
      key={address.id}
      style={[
        styles.card,
        selectedId === address.id && styles.defaultCard,
      ]}
      activeOpacity={0.8}
      onPress={() => toggleDefault(address.id)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.typeContainer}>
          <MapPin size={18} color={COLORS.primary.DEFAULT} />
          <AppText variant="sm" weight="semibold" style={styles.typeLabel}>
            {address.type}
          </AppText>
        </View>
        {selectedId === address.id && (
          <View style={styles.checkContainer}>
            <Check size={18} color={COLORS.primary.DEFAULT} />
          </View>
        )}
      </View>

      <View style={styles.addressDetails}>
        <AppText variant="md" weight="bold" style={styles.name}>
          {address.name}
        </AppText>
        <AppText variant="sm" numberOfLines={2} style={styles.street}>
          {address.street}
        </AppText>
        <AppText variant="sm" style={styles.location}>
          {address.city}, {address.zip}
        </AppText>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity 
          style={styles.actionBtn} 
          activeOpacity={0.7}
          onPress={() => handleOpenEdit(address)}
        >
          <Edit2 size={16} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          activeOpacity={0.7}
          onPress={() => handleDelete(address.id)}
        >
          <Trash2 size={16} color={COLORS.neutral[600]} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const hasAddresses = addresses.length > 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={24} color={COLORS.neutral[900]} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold" style={styles.headerTitle}>
          Addresses
        </AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {hasAddresses ? (
          addresses.map(renderAddressCard)
        ) : (
          <View style={styles.emptyState}>
            <MapPin size={64} color={COLORS.neutral[400]} />
            <AppText variant="lg" weight="semibold" style={styles.emptyTitle}>
              No Addresses
            </AppText>
            <AppText variant="sm" color={COLORS.neutral[500]} style={styles.emptySubtitle}>
              Add your first delivery address to get started.
            </AppText>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity style={styles.fab} activeOpacity={0.8} onPress={handleOpenAdd}>
        <Plus size={24} color={COLORS.neutral[0]} />
      </TouchableOpacity>

      {/* ── Address Form Modal ── */}
      <Modal visible={isModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboardAvoid}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <AppText variant="lg" weight="bold">
                  {editingId ? 'Edit Address' : 'Add New Address'}
                </AppText>
                <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                  <X size={24} color={COLORS.neutral[900]} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
                <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                  Address Type
                </AppText>
                <View style={styles.typeSelectorRow}>
                  {['Home', 'Work', 'Other'].map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={[
                        styles.typeSelBtn,
                        formType === t && styles.typeSelBtnActive,
                      ]}
                      onPress={() => setFormType(t)}
                    >
                      <AppText
                        variant="sm"
                        weight="semibold"
                        color={formType === t ? COLORS.neutral[0] : COLORS.neutral[900]}
                      >
                        {t}
                      </AppText>
                    </TouchableOpacity>
                  ))}
                </View>

                <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                  Receiver Full Name
                </AppText>
                <TextInput
                  value={formName}
                  onChangeText={setFormName}
                  placeholder="e.g. Stark"
                  placeholderTextColor={COLORS.neutral[400]}
                  style={styles.textInput}
                />

                <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                  Street Address
                </AppText>
                <TextInput
                  value={formStreet}
                  onChangeText={setFormStreet}
                  placeholder="e.g. 123 Maple Avenue"
                  placeholderTextColor={COLORS.neutral[400]}
                  style={styles.textInput}
                />

                <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                  City & State
                </AppText>
                <TextInput
                  value={formCity}
                  onChangeText={setFormCity}
                  placeholder="e.g. San Francisco, CA"
                  placeholderTextColor={COLORS.neutral[400]}
                  style={styles.textInput}
                />

                <AppText variant="sm" weight="semibold" style={styles.inputLabel}>
                  ZIP Code
                </AppText>
                <TextInput
                  value={formZip}
                  onChangeText={setFormZip}
                  placeholder="e.g. 94105"
                  placeholderTextColor={COLORS.neutral[400]}
                  keyboardType="numeric"
                  style={styles.textInput}
                />

                <View style={styles.switchRow}>
                  <AppText variant="sm" weight="semibold">
                    Set as Default Address
                  </AppText>
                  <Switch
                    value={formIsDefault}
                    onValueChange={setFormIsDefault}
                    trackColor={{ false: '#CBD5E1', true: COLORS.primary.DEFAULT }}
                  />
                </View>

                <TouchableOpacity style={styles.saveBtn} activeOpacity={0.8} onPress={handleSave}>
                  <AppText variant="md" weight="bold" color={COLORS.neutral[0]}>
                    Save Address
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
    borderRadius: BORDERS.radius.full,
    backgroundColor: 'rgba(255,255,255,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    lineHeight: 28,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 120,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 24,
    padding: SPACING.xl,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    ...SHADOWS.sm,
  },
  defaultCard: {
    borderColor: COLORS.primary.DEFAULT,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    ...SHADOWS.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  typeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    backgroundColor: 'rgba(124,58,237,0.1)',
    borderRadius: 20,
  },
  typeLabel: {
    color: COLORS.primary.DEFAULT,
  },
  checkContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(124,58,237,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addressDetails: {
    marginBottom: SPACING.md,
  },
  name: {
    marginBottom: SPACING.xs,
    color: COLORS.neutral[900],
  },
  street: {
    marginBottom: SPACING.xs,
    color: COLORS.neutral[900],
    lineHeight: 20,
  },
  location: {
    color: COLORS.neutral[600],
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SPACING.md,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0,0,0,0.04)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 100,
    gap: SPACING.lg,
  },
  emptyTitle: {
    color: COLORS.neutral[900],
  },
  emptySubtitle: {
    textAlign: 'center',
    maxWidth: 280,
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
    borderbWidth: 1,
    borderColor: COLORS.neutral[200],
    marginBottom: SPACING.lg,
  },
  modalForm: {
    width: '100%',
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
