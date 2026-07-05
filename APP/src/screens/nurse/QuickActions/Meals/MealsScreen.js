// src/screens/nurse/QuickActions/Meals/MealsScreen.js
import React, { useState, useCallback, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, ScrollView,
    Alert, ActivityIndicator, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import CalorieProgressBar from '../../../../components/nurse/CalorieProgressBar';
import { getIngredients, createMeal, getElderlyById, getMeals } from '../../../../services/apiClient';

// ── Category config ────────────────────────────────────────────────────────
const CATEGORIES = [
    { label: 'Protein', icon: 'fitness', color: '#73C7FF', value: 'Protein' },
    { label: 'Carbs', icon: 'restaurant', color: '#FFA726', value: 'Carbohydrate' },
    { label: 'Fat', icon: 'water', color: '#FFD54F', value: 'Fat' },
    { label: 'Veggies', icon: 'leaf', color: '#66BB6A', value: 'Vegetable' },
    { label: 'Fruits', icon: 'nutrition', color: '#EF5350', value: 'Fruit' },
];

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];
const MEAL_LABELS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' };

export default function MealsScreen({ route, navigation }) {
    const { elderlyId, elderName } = route.params || {};

    const [selectedMeal, setSelectedMeal] = useState('breakfast');
    const [selectedCategory, setSelectedCategory] = useState(null); // ✅ null = ยังไม่ได้เลือก
    const [ingredients, setIngredients] = useState([]);
    const [selectedIngr, setSelectedIngr] = useState(null);
    const [addedItems, setAddedItems] = useState([]);
    const [totalConsumed, setTotalConsumed] = useState(0);
    const [dailyGoal, setDailyGoal] = useState(1800);
    const [loadingIngr, setLoadingIngr] = useState(false);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState('');
    const [searchHistory, setSearchHistory] = useState([]); // ✅ ประวัติค้นหา max 3
    const [toast, setToast] = useState({ visible: false, message: '' });

    // ── โหลด TDEE ────────────────────────────────────────────────────
    useEffect(() => {
        (async () => {
            try {
                if (elderlyId) {
                    const elderly = await getElderlyById(elderlyId);
                    const tdee = elderly.newTDEE || elderly.baseTDEE;
                    if (tdee) { setDailyGoal(tdee); return; }
                }
                const stored = await AsyncStorage.getItem('dailyCalorieGoal');
                if (stored) setDailyGoal(Number(stored));
            } catch (e) {
                console.warn('Cannot load daily goal:', e.message);
            }
        })();
    }, [elderlyId]);

    // ── ดึง totalConsumed ────────────────────────────────────────────
    useEffect(() => {
        if (!elderlyId) return;
        (async () => {
            try {
                const meals = await getMeals(elderlyId);
                const consumed = meals
                    .filter(m => m.status === 'completed')
                    .reduce((sum, m) => sum + (m.totalCalories || 0), 0);
                setTotalConsumed(consumed);
            } catch (e) {
                console.warn('Cannot load consumed calories:', e.message);
            }
        })();
    }, [elderlyId]);

    // ── ดึง Ingredients เมื่อกด category ────────────────────────────
    const handleSelectCategory = async (catValue) => {
        setSelectedCategory(catValue);
        setSearch('');
        setSelectedIngr(null);
        setIngredients([]);
        setLoadingIngr(true);
        try {
            const data = await getIngredients({ category: catValue });
            setIngredients(data);
        } catch (e) {
            console.error('Fetch ingredients error:', e.message);
        } finally {
            setLoadingIngr(false);
        }
    };

    // ── filter ด้วย search (แสดงทั้งหมดถ้าไม่ได้พิมพ์) ────────────────
    const filteredIngredients = search.trim().length > 0
        ? ingredients.filter(i => i.name.toLowerCase().includes(search.toLowerCase()))
        : ingredients; // ✅ ถ้าไม่ได้พิมพ์ → แสดงทั้งหมดของ category

    // ── คำนวณแคลอรี ──────────────────────────────────────────────────
    const mealTotals = addedItems.reduce(
        (acc, item) => { acc.kcal += (item.caloriesPerGram || 0) * item.grams; return acc; },
        { kcal: 0 }
    );

    // ── เพิ่มวัตถุดิบ ─────────────────────────────────────────────────
    const handleAddIngredient = () => {
        if (!selectedIngr) return Alert.alert('แจ้งเตือน', 'กรุณาเลือกวัตถุดิบก่อน');
        const newItem = {
            id: Date.now(),
            ingredientId: selectedIngr._id,
            name: selectedIngr.name,
            grams: 50,
            step: null,
            caloriesPerGram: selectedIngr.caloriesPerGram || 0,
            unit: selectedIngr.unit || 'g',
        };
        setAddedItems(prev => [...prev, newItem]);
    };

    // ── บันทึกมื้ออาหาร ───────────────────────────────────────────────
    const handleSaveMeal = async () => {
        if (!elderlyId) {
            return Alert.alert('แจ้งเตือน', 'ไม่พบข้อมูลผู้สูงอายุ\nกรุณาเปิดหน้านี้จาก Tasks ของผู้สูงอายุ');
        }
        if (addedItems.length === 0) {
            return Alert.alert('แจ้งเตือน', 'กรุณาเพิ่มวัตถุดิบก่อนบันทึก');
        }
        setSaving(true);
        try {
            const payload = {
                elderly: elderlyId,
                mealType: selectedMeal,
                items: addedItems.map(i => ({ ingredient: i.ingredientId, quantity: i.grams })),
                date: new Date().toISOString(),
            };
            await createMeal(payload);
            const meals = await getMeals(elderlyId);
            const consumed = meals
                .filter(m => m.status === 'completed')
                .reduce((sum, m) => sum + (m.totalCalories || 0), 0);
            setTotalConsumed(consumed);
            showToast(`บันทึกมื้อ${MEAL_LABELS[selectedMeal]} (${Math.round(mealTotals.kcal)} kcal) สำเร็จ`);
            setAddedItems([]);
        } catch (err) {
            Alert.alert('เกิดข้อผิดพลาด', err.response?.data?.message || err.message);
        } finally {
            setSaving(false);
        }
    };

    // ── บันทึกประวัติการค้นหา ─────────────────────────────────────────
    const saveSearchHistory = (term) => {
        if (!term.trim()) return;
        setSearchHistory(prev => {
            const filtered = prev.filter(h => h !== term.trim());
            return [term.trim(), ...filtered].slice(0, 3); // max 3
        });
    };

    const showToast = (message) => {
        setToast({ visible: true, message });
        setTimeout(() => setToast({ visible: false, message: '' }), 2500);
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>Meal Planning</Text>
                    {elderName && <Text style={styles.headerSub}>{elderName}</Text>}
                </View>
                <View style={styles.dateBadge}>
                    <Text style={styles.dateText}>Today</Text>
                    <Ionicons name="calendar-outline" size={16} color="#73C7FF" />
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Progress Bar */}
                <View style={styles.topProgressCard}>
                    <CalorieProgressBar
                        consumed={totalConsumed + Math.round(mealTotals.kcal)}
                        target={dailyGoal}
                        label="Daily Calorie Intake"
                    />
                    <Text style={styles.goalNote}>
                        เป้าหมาย: {dailyGoal} kcal/วัน
                    </Text>
                </View>

                {/* Meal Tabs */}
                <View style={styles.mealTabs}>
                    {MEAL_TYPES.map(m => (
                        <TouchableOpacity
                            key={m}
                            style={[styles.mealTab, selectedMeal === m && styles.activeTab]}
                            onPress={() => setSelectedMeal(m)}
                        >
                            <Text style={[styles.tabText, selectedMeal === m && styles.activeTabText]}>
                                {MEAL_LABELS[m]}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Add Ingredient */}
                <View style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>Add Ingredient</Text>

                    {/* Category icons */}
                    <View style={styles.iconRow}>
                        {CATEGORIES.map(cat => (
                            <TouchableOpacity
                                key={cat.value}
                                style={styles.iconItem}
                                onPress={() => handleSelectCategory(cat.value)}
                            >
                                <View style={[
                                    styles.iconCircle,
                                    { backgroundColor: cat.color + '15' },
                                    selectedCategory === cat.value && { borderColor: cat.color, borderWidth: 2 },
                                ]}>
                                    <Ionicons name={cat.icon} size={26} color={cat.color} />
                                </View>
                                <Text style={styles.iconLabel}>{cat.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* ✅ แสดง search + chips เฉพาะเมื่อเลือก category แล้ว */}
                    {!selectedCategory ? (
                        <View style={styles.hintBox}>
                            <Ionicons name="finger-print" size={30} color="#C8D8E8" />
                            <Text style={styles.hintText}>เลือกหมวดหมู่วัตถุดิบด้านบนก่อน</Text>
                        </View>
                    ) : (
                        <>
                            {/* Search */}
                            <View style={styles.searchRow}>
                                <Ionicons name="search" size={16} color="#999" style={{ marginRight: 8 }} />
                                <TextInput
                                    style={styles.searchInput}
                                    placeholder="ค้นหาวัตถุดิบ..."
                                    value={search}
                                    onChangeText={setSearch}
                                    onSubmitEditing={() => saveSearchHistory(search)}
                                    returnKeyType="search"
                                />
                                {search.length > 0 && (
                                    <TouchableOpacity onPress={() => { setSearch(''); setSelectedIngr(null); }}>
                                        <Ionicons name="close-circle" size={18} color="#bbb" />
                                    </TouchableOpacity>
                                )}
                            </View>

                            {/* Chips — แสดงเฉพาะเมื่อพิมพ์ค้นหา */}
                            {loadingIngr ? (
                                <ActivityIndicator color="#73C7FF" style={{ marginVertical: 12 }} />
                            ) : filteredIngredients.length === 0 ? (
                                <Text style={styles.emptyChip}>ไม่พบวัตถุดิบที่ค้นหา</Text>
                            ) : (
                                <View style={styles.chipsContainer}>
                                    {filteredIngredients.map(item => (
                                        <TouchableOpacity
                                            key={item._id}
                                            style={[
                                                styles.chip,
                                                selectedIngr?._id === item._id && styles.activeChip,
                                            ]}
                                            onPress={() => { setSelectedIngr(item); saveSearchHistory(search); }}
                                        >
                                            <Text style={[
                                                styles.chipText,
                                                selectedIngr?._id === item._id && { color: 'white' },
                                            ]}>
                                                {item.name}
                                            </Text>
                                            <Text style={[
                                                styles.chipCal,
                                                selectedIngr?._id === item._id && { color: 'rgba(255,255,255,0.8)' },
                                            ]}>
                                                {item.caloriesPerGram} kcal/g
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}
                        </>
                    )}

                    <TouchableOpacity style={styles.addBtn} onPress={handleAddIngredient}>
                        <Ionicons name="add" size={24} color="white" />
                        <Text style={styles.addBtnText}>Add Ingredient</Text>
                    </TouchableOpacity>
                </View>

                {/* Added Items */}
                {addedItems.map(item => (
                    <View key={item.id} style={styles.itemCard}>
                        <View style={styles.itemHeader}>
                            <Text style={styles.itemName}>{item.name}</Text>
                            <TouchableOpacity onPress={() => setAddedItems(prev => prev.filter(i => i.id !== item.id))}>
                                <Ionicons name="trash" size={20} color="#EF5350" />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.stepRow}>
                            <Text style={styles.stepLabel}>Step</Text>
                            {[10, 25, 50, 100].map(step => (
                                <TouchableOpacity
                                    key={step}
                                    style={[styles.stepBtn, item.step === step && styles.stepBtnActive]}
                                    onPress={() =>
                                        setAddedItems(prev => prev.map(i =>
                                            i.id === item.id ? { ...i, step, grams: step } : i
                                        ))
                                    }
                                >
                                    <Text style={[styles.stepBtnText, item.step === step && styles.stepBtnTextActive]}>
                                        {step}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <View style={styles.counterRow}>
                            <View style={styles.counter}>
                                <TouchableOpacity
                                    style={styles.counterBtn}
                                    onPress={() =>
                                        setAddedItems(prev => prev.map(i =>
                                            i.id === item.id ? { ...i, grams: Math.max(1, i.grams - 1) } : i
                                        ))
                                    }
                                >
                                    <Ionicons name="remove" size={18} color="#333" />
                                </TouchableOpacity>
                                <TextInput
                                    style={styles.gramsInput}
                                    keyboardType="numeric"
                                    value={String(item.grams)}
                                    onChangeText={(val) => {
                                        const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
                                        setAddedItems(prev => prev.map(i =>
                                            i.id === item.id ? { ...i, grams: isNaN(num) ? 0 : num } : i
                                        ));
                                    }}
                                    onBlur={() =>
                                        setAddedItems(prev => prev.map(i =>
                                            i.id === item.id ? { ...i, grams: Math.max(1, i.grams) } : i
                                        ))
                                    }
                                />
                                <Text style={styles.gramsUnit}>g</Text>
                                <TouchableOpacity
                                    style={styles.counterBtn}
                                    onPress={() =>
                                        setAddedItems(prev => prev.map(i =>
                                            i.id === item.id ? { ...i, grams: i.grams + 1 } : i
                                        ))
                                    }
                                >
                                    <Ionicons name="add" size={18} color="#333" />
                                </TouchableOpacity>
                            </View>
                            <Text style={styles.itemKcal}>
                                {(item.caloriesPerGram * item.grams).toFixed(0)} kcal
                            </Text>
                        </View>
                    </View>
                ))}

                {/* Meal Summary */}
                <View style={styles.summaryCard}>
                    <Text style={styles.sectionTitle}>Meal Summary</Text>
                    <View style={styles.totalCalRow}>
                        <Text style={styles.totalCalLabel}>Meal Calories</Text>
                        <Text style={styles.totalCalValue}>{Math.round(mealTotals.kcal)} kcal</Text>
                    </View>
                    <Text style={styles.summaryNote}>
                        {addedItems.length === 0 ? 'ยังไม่มีวัตถุดิบที่เพิ่ม' : `${addedItems.length} วัตถุดิบ`}
                    </Text>
                </View>

                {/* Save Button */}
                <TouchableOpacity
                    style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                    onPress={handleSaveMeal}
                    disabled={saving}
                >
                    {saving ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text style={styles.saveBtnText}>
                            {elderlyId ? 'บันทึกมื้ออาหาร' : 'บันทึก (ไม่มี elderlyId)'}
                        </Text>
                    )}
                </TouchableOpacity>

                {toast.visible && (
                    <View style={styles.toast}>
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                        <Text style={styles.toastText}>{toast.message}</Text>
                    </View>
                )}

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 15, backgroundColor: 'white' },
    headerTitle: { fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
    headerSub: { fontSize: 12, color: '#2FA4E7', textAlign: 'center' },
    dateBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F9FF', padding: 8, borderRadius: 10 },
    dateText: { color: '#73C7FF', fontWeight: 'bold', fontSize: 12, marginRight: 4 },
    scrollContent: { padding: 16 },
    topProgressCard: { backgroundColor: 'white', padding: 20, borderRadius: 20, marginBottom: 15, elevation: 2 },
    goalNote: { fontSize: 11, color: '#999', textAlign: 'right', marginTop: 6 },
    mealTabs: { flexDirection: 'row', backgroundColor: '#F0F0F0', borderRadius: 12, padding: 4, marginBottom: 20 },
    mealTab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
    activeTab: { backgroundColor: '#73C7FF' },
    tabText: { color: '#888', fontWeight: 'bold' },
    activeTabText: { color: 'white' },
    sectionCard: { backgroundColor: 'white', borderRadius: 20, padding: 15, marginBottom: 15, elevation: 1 },
    sectionTitle: { fontSize: 15, fontWeight: 'bold', marginBottom: 15 },
    iconRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
    iconItem: { alignItems: 'center' },
    iconCircle: { width: 62, height: 62, borderRadius: 31, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
    iconLabel: { fontSize: 11, color: '#555', fontWeight: '600', marginTop: 2 },
    hintBox: { alignItems: 'center', paddingVertical: 16, gap: 6 },
    hintText: { color: '#bbb', fontSize: 13, textAlign: 'center' },
    searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 12 },
    searchInput: { flex: 1, fontSize: 13, color: '#333' },
    chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 15 },
    chip: { backgroundColor: '#F5F5F5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, marginRight: 8, marginBottom: 8 },
    activeChip: { backgroundColor: '#73C7FF' },
    chipText: { fontSize: 12, color: '#666', fontWeight: '500' },
    chipCal: { fontSize: 10, color: '#aaa' },
    emptyChip: { color: '#aaa', fontSize: 13, padding: 8 },
    historyBox: { marginBottom: 12 },
    historyLabel: { fontSize: 11, color: '#bbb', marginBottom: 6, fontWeight: '600' },
    historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 8, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
    historyText: { fontSize: 13, color: '#666' },
    addBtn: { backgroundColor: '#73C7FF', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 14, borderRadius: 12, marginTop: 8 },
    addBtnText: { color: 'white', fontWeight: 'bold', marginLeft: 8 },
    itemCard: { backgroundColor: 'white', borderRadius: 18, padding: 15, marginBottom: 15, borderLeftWidth: 4, borderLeftColor: '#73C7FF', elevation: 1 },
    itemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    itemName: { fontWeight: 'bold', fontSize: 16 },
    stepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 6 },
    stepLabel: { fontSize: 12, color: '#999', marginRight: 2 },
    stepBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, backgroundColor: '#F0F0F0' },
    stepBtnActive: { backgroundColor: '#73C7FF' },
    stepBtnText: { fontSize: 12, color: '#666', fontWeight: '600' },
    stepBtnTextActive: { color: 'white' },
    counterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    counter: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FA', borderRadius: 12, paddingHorizontal: 4, paddingVertical: 2 },
    counterBtn: { padding: 6 },
    gramsInput: { minWidth: 44, textAlign: 'center', fontWeight: 'bold', fontSize: 16, color: '#333', paddingHorizontal: 4 },
    gramsUnit: { fontSize: 13, color: '#999', marginRight: 4 },
    itemKcal: { fontSize: 18, fontWeight: 'bold', color: '#73C7FF' },
    summaryCard: { backgroundColor: '#F0F9FF', borderRadius: 20, padding: 20, marginBottom: 15 },
    totalCalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#D1E9FF', paddingTop: 10, marginBottom: 8 },
    totalCalLabel: { fontSize: 16, fontWeight: 'bold' },
    totalCalValue: { fontSize: 22, fontWeight: 'bold', color: '#006699' },
    summaryNote: { fontSize: 12, color: '#999' },
    saveBtn: { backgroundColor: '#006699', padding: 18, borderRadius: 14, alignItems: 'center' },
    saveBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
    toast: { position: 'absolute', bottom: 40, left: 20, right: 20, backgroundColor: '#4CAF50', borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', elevation: 6, zIndex: 999 },
    toastText: { color: 'white', marginLeft: 10, fontSize: 14, fontWeight: '500', flex: 1 },
});