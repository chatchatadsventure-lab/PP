import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, TextInput,
    Alert, Platform, ScrollView, Modal, FlatList, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getIngredients } from '../../../services/apiClient';

const CATEGORIES = [
    { label: 'Protein',  icon: 'fitness',    color: '#73C7FF', value: 'Protein'      },
    { label: 'Carbs',    icon: 'restaurant', color: '#FFA726', value: 'Carbohydrate' },
    { label: 'Fat',      icon: 'water',      color: '#FFD54F', value: 'Fat'          },
    { label: 'Veggies',  icon: 'leaf',       color: '#66BB6A', value: 'Vegetable'    },
    { label: 'Fruits',   icon: 'nutrition',  color: '#EF5350', value: 'Fruit'        },
];

export default function QuickCalculateScreen({ navigation }) {
    const [grams, setGrams] = useState('');
    const [ingredients, setIngredients] = useState([]);
    const [selectedIngr, setSelectedIngr] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState('Protein');
    const [addedItems, setAddedItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [search, setSearch] = useState('');

    useEffect(() => {
        fetchIngredients();
    }, [selectedCategory]);

    const fetchIngredients = async () => {
        setLoading(true);
        try {
            const data = await getIngredients({ category: selectedCategory });
            setIngredients(data);
            if (data.length > 0) setSelectedIngr(data[0]);
        } catch (e) {
            console.error('fetch ingredients error:', e.message);
        } finally {
            setLoading(false);
        }
    };

    const filteredIngredients = ingredients.filter(i =>
        i.name.toLowerCase().includes(search.toLowerCase())
    );

    const totalKcal = addedItems.reduce((sum, item) =>
        sum + (item.caloriesPerGram * item.grams), 0
    );

    const handleAdd = () => {
        if (!selectedIngr) return Alert.alert('แจ้งเตือน', 'กรุณาเลือกวัตถุดิบก่อน');
        if (!grams || isNaN(grams) || parseFloat(grams) <= 0) {
            return Alert.alert('แจ้งเตือน', 'กรุณากรอกจำนวนกรัมให้ถูกต้อง');
        }
        setAddedItems(prev => [...prev, {
            id: Date.now(),
            name: selectedIngr.name,
            grams: parseFloat(grams),
            caloriesPerGram: selectedIngr.caloriesPerGram || 0,
        }]);
        setGrams('');
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Quick Cal Calculator</Text>
                <Text style={styles.headerSub}>คำนวณแคลอรี่จากวัตถุดิบ</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Card Input */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>เพิ่มวัตถุดิบ</Text>

                    {/* Category Icons */}
                    <View style={styles.iconRow}>
                        {CATEGORIES.map(cat => (
                            <TouchableOpacity
                                key={cat.value}
                                style={styles.iconItem}
                                onPress={() => { setSelectedCategory(cat.value); setSearch(''); }}
                            >
                                <View style={[
                                    styles.iconCircle,
                                    { backgroundColor: cat.color + '15' },
                                    selectedCategory === cat.value && { borderColor: cat.color, borderWidth: 2 }
                                ]}>
                                    <Ionicons name={cat.icon} size={20} color={cat.color} />
                                </View>
                                <Text style={styles.iconLabel}>{cat.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Dropdown เลือกวัตถุดิบ */}
                    <Text style={styles.label}>วัตถุดิบ</Text>
                    <TouchableOpacity style={styles.dropdown} onPress={() => setModalVisible(true)}>
                        <Text style={styles.dropdownText}>
                            {selectedIngr ? `${selectedIngr.name} (${selectedIngr.caloriesPerGram} kcal/g)` : 'เลือกวัตถุดิบ...'}
                        </Text>
                        <Ionicons name="chevron-down" size={20} color="#CCC" />
                    </TouchableOpacity>

                    {/* กรอกกรัม */}
                    <Text style={styles.label}>จำนวน (กรัม)</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="0"
                        keyboardType="numeric"
                        value={grams}
                        onChangeText={setGrams}
                        placeholderTextColor="#CCC"
                    />

                    <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
                        <Ionicons name="add" size={24} color="white" />
                        <Text style={styles.addBtnText}>Add Ingredient</Text>
                    </TouchableOpacity>
                </View>

                {/* รายการที่เพิ่มแล้ว */}
                {addedItems.length > 0 && (
                    <View style={styles.listCard}>
                        <View style={styles.listHeader}>
                            <Text style={styles.cardTitle}>รายการที่เพิ่มแล้ว</Text>
                            <TouchableOpacity onPress={() => setAddedItems([])}>
                                <Text style={{ color: '#EF5350', fontSize: 13, fontWeight: '600' }}>ล้างทั้งหมด</Text>
                            </TouchableOpacity>
                        </View>
                        {addedItems.map(item => (
                            <View key={item.id} style={styles.itemRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.itemName}>{item.name}</Text>
                                    <Text style={styles.itemDetail}>
                                        {item.grams} g × {item.caloriesPerGram} kcal/g
                                    </Text>
                                </View>
                                <Text style={styles.itemKcal}>
                                    {Math.round(item.caloriesPerGram * item.grams)} kcal
                                </Text>
                                <TouchableOpacity
                                    onPress={() => setAddedItems(prev => prev.filter(i => i.id !== item.id))}
                                    style={{ marginLeft: 12 }}
                                >
                                    <Ionicons name="trash-outline" size={20} color="#EF5350" />
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>
                )}

                <View style={{ height: 120 }} />
            </ScrollView>

            {/* Result Bar */}
            <View style={styles.resultBar}>
                <View style={styles.resultTextCol}>
                    <Text style={styles.resultLabel}>Total Calories</Text>
                    <Text style={styles.resultValue}>{Math.round(totalKcal)} kcal</Text>
                </View>
                <View style={styles.fireIconBg}>
                    <Ionicons name="flame" size={32} color="white" />
                </View>
            </View>

            {/* Modal Dropdown */}
            <Modal visible={modalVisible} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>เลือกวัตถุดิบ</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.searchRow}>
                            <Ionicons name="search" size={16} color="#999" style={{ marginRight: 8 }} />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="ค้นหา..."
                                value={search}
                                onChangeText={setSearch}
                            />
                        </View>

                        {loading ? (
                            <ActivityIndicator color="#73C7FF" style={{ marginVertical: 20 }} />
                        ) : (
                            <FlatList
                                data={filteredIngredients}
                                keyExtractor={item => item._id}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={[
                                            styles.modalItem,
                                            selectedIngr?._id === item._id && styles.modalItemActive
                                        ]}
                                        onPress={() => {
                                            setSelectedIngr(item);
                                            setModalVisible(false);
                                            setSearch('');
                                        }}
                                    >
                                        <Text style={[
                                            styles.modalItemText,
                                            selectedIngr?._id === item._id && { color: '#73C7FF', fontWeight: 'bold' }
                                        ]}>
                                            {item.name}
                                        </Text>
                                        <Text style={styles.modalItemKcal}>{item.caloriesPerGram} kcal/g</Text>
                                    </TouchableOpacity>
                                )}
                                ListEmptyComponent={
                                    <Text style={{ color: '#999', textAlign: 'center', marginTop: 20 }}>
                                        ไม่พบวัตถุดิบ
                                    </Text>
                                }
                            />
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container:       { flex: 1, backgroundColor: '#F9FAFB' },
    header:          {
        backgroundColor: '#5DBCFC',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: 30,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    backBtn:         { marginBottom: 12 },
    headerTitle:     { fontSize: 24, fontWeight: 'bold', color: 'white' },
    headerSub:       { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
    scrollContent:   { padding: 16, paddingTop: 16 },

    card:            { backgroundColor: 'white', borderRadius: 25, padding: 20, marginTop: 0, elevation: 8, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, marginBottom: 16 },
    cardTitle:       { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 16 },

    iconRow:         { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    iconItem:        { alignItems: 'center' },
    iconCircle:      { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
    iconLabel:       { fontSize: 9, color: '#999' },

    label:           { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
    dropdown:        { borderWidth: 1, borderColor: '#EEE', borderRadius: 12, padding: 14, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
    dropdownText:    { fontSize: 15, color: '#333', flex: 1 },
    input:           { borderBottomWidth: 1, borderBottomColor: '#EEE', fontSize: 26, paddingVertical: 8, marginBottom: 20, fontWeight: 'bold', color: '#333' },
    addBtn:          { backgroundColor: '#73C7FF', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 16, borderRadius: 16 },
    addBtnText:      { color: 'white', fontWeight: 'bold', fontSize: 16, marginLeft: 10 },

    listCard:        { backgroundColor: 'white', borderRadius: 20, padding: 16, elevation: 3, marginBottom: 16 },
    listHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    itemRow:         { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
    itemName:        { fontSize: 14, fontWeight: '600', color: '#333' },
    itemDetail:      { fontSize: 12, color: '#999', marginTop: 2 },
    itemKcal:        { fontSize: 16, fontWeight: 'bold', color: '#73C7FF' },

    resultBar:       { position: 'absolute', bottom: 30, left: 20, right: 20, backgroundColor: '#5DBCFC', borderRadius: 20, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 10 },
    resultTextCol:   { flex: 1 },
    resultLabel:     { color: 'white', fontSize: 14, opacity: 0.9 },
    resultValue:     { color: 'white', fontSize: 34, fontWeight: 'bold', marginTop: 4 },
    fireIconBg:      { backgroundColor: 'rgba(255,255,255,0.25)', padding: 12, borderRadius: 18 },

    modalOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    modalCard:       { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '70%' },
    modalHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    modalTitle:      { fontSize: 18, fontWeight: 'bold', color: '#333' },
    searchRow:       { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 12 },
    searchInput:     { flex: 1, fontSize: 14, color: '#333' },
    modalItem:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
    modalItemActive: { backgroundColor: '#F0F9FF' },
    modalItemText:   { fontSize: 15, color: '#333' },
    modalItemKcal:   { fontSize: 13, color: '#999' },
});