import { useState } from 'react';
import {
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
    ChevronRight,
    LogOut,
    ShieldCheck,
} from 'lucide-react-native';
import AppText from '@/components/AppText';
import { BORDERS, COLORS, SHADOWS, SPACING } from '@/lib/theme';
import { useAuth } from '@/context/AuthContext';
import {
    ACCOUNT_SETTINGS,
    APP_SETTINGS,
    ORDER_SETTINGS,
    SUPPORT_SETTINGS,
    UI_TEXT,
} from '@/lib/constants';

type SettingsItem =
    | (typeof ACCOUNT_SETTINGS)[number]
    | (typeof ORDER_SETTINGS)[number]
    | (typeof APP_SETTINGS)[number]
    | (typeof SUPPORT_SETTINGS)[number];

const SECTION_TITLES: Record<string, string> = {
    ACCOUNT: 'Account',
    ORDERS: 'Orders',
    PREFERENCES: 'Preferences',
    SUPPORT: 'Support',
};

const ITEM_ACCENTS: Record<string, string> = {
    profile: '#818CF8',
    addresses: '#38BDF8',
    payment: '#22C55E',
    orders: '#14B8A6',
    wishlist: '#FB7185',
    notif: '#60A5FA',
    dark: '#A78BFA',
    lang: '#F59E0B',
    help: '#2DD4BF',
    privacy: '#94A3B8',
};

export default function SettingsScreen() {
    const router = useRouter();
    const { user, logout } = useAuth();
    const [settings, setSettings] = useState<Record<string, boolean>>({
        notif: true,
        dark: false,
    });

    const toggleSetting = (id: string) => {
        setSettings((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const handleLogout = () => {
        Alert.alert(UI_TEXT.SIGN_OUT, UI_TEXT.LOGOUT_CONFIRM, [
            { text: UI_TEXT.CANCEL, style: 'cancel' },
            {
                text: UI_TEXT.SIGN_OUT,
                style: 'destructive',
                onPress: async () => {
                    await logout();
                    router.replace('/(auth)/login');
                },
            },
        ]);
    };

    const avatarLabel = (user?.name || user?.email || 'U')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('')
        .slice(0, 2);

    const handlePress = (item: SettingsItem) => {
        if (item.type === 'link' && 'route' in item && item.route) {
            router.push(item.route as any);
        }
    };

    const renderSettingItem = (item: SettingsItem, isLast: boolean) => {
        const IconComponent = item.icon;
        const iconTint = ITEM_ACCENTS[item.id] || COLORS.info.DEFAULT;

        return (
            <View key={item.id}>
                <TouchableOpacity
                    style={styles.settingItem}
                    activeOpacity={item.type === 'link' ? 0.82 : 1}
                    onPress={() => handlePress(item)}
                >
                    <View style={[styles.settingIconShell, { backgroundColor: `${iconTint}15` }]}>
                        <IconComponent size={20} color={iconTint} />
                    </View>

                    <View style={styles.settingContent}>
                        <AppText variant="md" weight="semibold" color={COLORS.neutral[900]}>
                            {item.title}
                        </AppText>
                        {'subtitle' in item && item.subtitle ? (
                            <AppText variant="xs" color={COLORS.neutral[500]}>
                                {item.subtitle}
                            </AppText>
                        ) : null}
                    </View>

                    {item.type === 'toggle' ? (
                        <Switch
                            value={settings[item.id]}
                            onValueChange={() => toggleSetting(item.id)}
                            trackColor={{
                                false: 'rgba(148,163,184,0.3)',
                                true: COLORS.primary.DEFAULT,
                            }}
                            thumbColor={settings[item.id] ? '#F8FAFC' : '#CBD5E1'}
                            ios_backgroundColor="rgba(148,163,184,0.2)"
                        />
                    ) : (
                        <View style={styles.chevronShell}>
                            <ChevronRight size={18} color={COLORS.neutral[400]} />
                        </View>
                    )}
                </TouchableOpacity>
                {!isLast ? <View style={styles.divider} /> : null}
            </View>
        );
    };

    const renderSection = (
        title: string,
        eyebrow: string,
        items: readonly SettingsItem[],
    ) => (
        <View style={styles.section} key={title}>
            <View style={styles.sectionHeader}>
                <AppText variant="xs" weight="bold" color={COLORS.neutral[500]} style={styles.sectionEyebrow}>
                    {eyebrow}
                </AppText>
                <AppText variant="lg" weight="bold" color={COLORS.neutral[900]}>
                    {SECTION_TITLES[title]}
                </AppText>
            </View>

            <View style={styles.sectionCard}>
                {items.map((item, index) => renderSettingItem(item, index === items.length - 1))}
            </View>
        </View>
    );

    return (
        <LinearGradient
            colors={['#f5f3ff', '#f8fafc', '#e2e8f0']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.screen}
        >
            <StatusBar barStyle="dark-content" />

            <View style={styles.orbOne} />
            <View style={styles.orbTwo} />

            <SafeAreaView style={styles.container} edges={['top']}>
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        <View>
                            <AppText variant="sm" weight="bold" color={COLORS.primary.DEFAULT} style={styles.headerEyebrow}>
                                ACCOUNT HUB
                            </AppText>
                            <AppText variant="3xl" weight="bold" color={COLORS.neutral[900]}>
                                Settings
                            </AppText>
                        </View>
                    </View>

                    <LinearGradient
                        colors={[COLORS.primary.DEFAULT, '#4f46e5']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.heroCard}
                    >
                        <View style={styles.heroTopRow}>
                            <View style={styles.heroStatus}>
                                <ShieldCheck size={14} color="#86EFAC" />
                                <AppText variant="xs" weight="bold" color="#DCFCE7">
                                    Protected
                                </AppText>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={styles.profileCard}
                            activeOpacity={0.9}
                            onPress={() => router.push('/profile')}
                        >
                            <View style={styles.avatar}>
                                <AppText variant="xl" weight="bold" color={COLORS.primary.DEFAULT}>
                                    {avatarLabel}
                                </AppText>
                            </View>

                            <View style={styles.profileContent}>
                                <AppText variant="lg" weight="bold" color={COLORS.neutral[0]}>
                                    {user?.name || 'Guest User'}
                                </AppText>
                                <AppText variant="sm" color="rgba(255,255,255,0.75)">
                                    {user?.email || 'Sign in to sync your account'}
                                </AppText>
                            </View>

                            <View style={styles.profileChevron}>
                                <ChevronRight size={20} color={COLORS.neutral[0]} />
                            </View>
                        </TouchableOpacity>

                        <View style={styles.statsRow}>
                            <View style={styles.statCard}>
                                <AppText variant="xl" weight="bold" color={COLORS.neutral[0]}>
                                    5
                                </AppText>
                                <AppText variant="xs" weight="medium" color="rgba(255,255,255,0.64)">
                                    Active orders
                                </AppText>
                            </View>
                            <View style={styles.statCard}>
                                <AppText variant="xl" weight="bold" color={COLORS.neutral[0]}>
                                    9
                                </AppText>
                                <AppText variant="xs" weight="medium" color="rgba(255,255,255,0.64)">
                                    Delivered items
                                </AppText>
                            </View>
                            <View style={styles.statCard}>
                                <AppText variant="xl" weight="bold" color={COLORS.neutral[0]}>
                                    3
                                </AppText>
                                <AppText variant="xs" weight="medium" color="rgba(255,255,255,0.64)">
                                    Saved wallets
                                </AppText>
                            </View>
                        </View>
                    </LinearGradient>

                    {renderSection('ACCOUNT', 'IDENTITY', ACCOUNT_SETTINGS)}
                    {renderSection('ORDERS', 'SHOPPING', ORDER_SETTINGS)}
                    {renderSection('PREFERENCES', 'EXPERIENCE', APP_SETTINGS)}
                    {renderSection('SUPPORT', 'TRUST', SUPPORT_SETTINGS)}

                    <TouchableOpacity
                        style={styles.logoutButton}
                        activeOpacity={0.88}
                        onPress={handleLogout}
                    >
                        <View style={styles.logoutIcon}>
                            <LogOut size={18} color="#B91C1C" />
                        </View>
                        <View style={styles.logoutContent}>
                            <AppText variant="md" weight="bold" color={COLORS.neutral[900]}>
                                {UI_TEXT.SIGN_OUT}
                            </AppText>
                            <AppText variant="xs" color={COLORS.neutral[500]}>
                                End this session on this device
                            </AppText>
                        </View>
                        <ChevronRight size={18} color={COLORS.neutral[400]} />
                    </TouchableOpacity>

                    <AppText variant="xs" color={COLORS.neutral[400]} style={styles.version}>
                        ShopHub v1.0.0
                    </AppText>
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    orbOne: {
        position: 'absolute',
        top: 120,
        right: -45,
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: 'rgba(124,58,237,0.03)',
    },
    orbTwo: {
        position: 'absolute',
        top: 340,
        left: -65,
        width: 220,
        height: 220,
        borderRadius: 110,
        backgroundColor: 'rgba(124,58,237,0.02)',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: SPACING.lg,
        paddingBottom: SPACING['3xl'],
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: SPACING.lg,
        paddingTop: SPACING.md,
    },
    headerEyebrow: {
        letterSpacing: 1.2,
        marginBottom: SPACING.xs,
    },
    heroCard: {
        borderRadius: 28,
        padding: SPACING.xl,
        marginBottom: SPACING.xl,
        ...SHADOWS.md,
    },
    heroTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: SPACING.lg,
        gap: SPACING.sm,
    },
    heroStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.xs,
        paddingHorizontal: SPACING.md,
        paddingVertical: 4,
        borderRadius: BORDERS.radius.full,
        backgroundColor: 'rgba(255,255,255,0.18)',
    },
    profileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 24,
        padding: SPACING.md,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    avatar: {
        width: 58,
        height: 58,
        borderRadius: 20,
        backgroundColor: '#ffffff',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.md,
    },
    profileContent: {
        flex: 1,
    },
    profileChevron: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.12)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    statsRow: {
        flexDirection: 'row',
        gap: SPACING.sm,
        marginTop: SPACING.lg,
    },
    statCard: {
        flex: 1,
        paddingVertical: SPACING.sm,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
    },
    section: {
        marginBottom: SPACING.lg,
    },
    sectionHeader: {
        marginBottom: SPACING.sm,
        paddingHorizontal: SPACING.xs,
    },
    sectionEyebrow: {
        letterSpacing: 1.2,
        marginBottom: 2,
    },
    sectionCard: {
        borderRadius: 24,
        backgroundColor: '#ffffff',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        borderWidth: 1,
        borderColor: 'rgba(0, 0, 0, 0.05)',
        ...SHADOWS.sm,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 70,
        gap: SPACING.md,
    },
    settingIconShell: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingContent: {
        flex: 1,
        gap: 1,
    },
    chevronShell: {
        width: 28,
        height: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.neutral[200],
        marginLeft: 60,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        padding: SPACING.lg,
        borderRadius: 24,
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
        ...SHADOWS.sm,
        marginTop: SPACING.sm,
    },
    logoutIcon: {
        width: 40,
        height: 40,
        borderRadius: 14,
        backgroundColor: '#FEE2E2',
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoutContent: {
        flex: 1,
    },
    version: {
        textAlign: 'center',
        marginTop: SPACING.lg,
        marginBottom: 20,
    },
});
