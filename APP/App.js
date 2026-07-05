import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAuthData } from './src/services/apiClient';
import { io } from 'socket.io-client';
import { API_BASE_URL } from './src/config';
import { SocketContext } from './src/contexts/SocketContext';
import { AuthContext } from './src/contexts/AuthContext';

import LoginScreen from './src/screens/Login/LoginScreen';
import TabNavigator from './src/navigation/TabNavigator'; // ของญาติ
import NurseStackNavigator from './src/navigation/NurseStackNavigator';
import ElderlyScreen from './src/screens/elderly/ElderlyScreen';
const Stack = createNativeStackNavigator();

export default function App() {
  const [loading, setLoading]     = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole]     = useState(null);
  const [socket, setSocket]       = useState(null);

  useEffect(() => {
    const checkToken = async () => {
      try {
        const token     = await AsyncStorage.getItem('token');
        const userId    = await AsyncStorage.getItem('userId');
        const role      = await AsyncStorage.getItem('role');
        const patientId = await AsyncStorage.getItem('patientId');

        if (token && userId) {
          setAuthData(token, patientId || userId, userId);
          setUserRole(role);
          setIsLoggedIn(true);

          const newSocket = io(API_BASE_URL, {
            auth: { token },
            transports: ['websocket'],
          });
          newSocket.on('connect', () => console.log('Socket connected'));
          newSocket.on('connect_error', (err) => console.warn('Socket error:', err.message));
          setSocket(newSocket);
        }
      } catch (err) {
        console.log('Error loading token:', err);
      } finally {
        setLoading(false);
      }
    };
    checkToken();
  }, []);

  const handleLogin = async (token, role) => {
    const userId    = await AsyncStorage.getItem('userId');
    const patientId = await AsyncStorage.getItem('patientId');
    setAuthData(token, patientId || userId, userId);

    setUserRole(role);
    setIsLoggedIn(true);

    const newSocket = io(API_BASE_URL, {
      auth: { token },
      transports: ['websocket'],
    });
    newSocket.on('connect', () => console.log('Socket connected after login'));
    setSocket(newSocket);
  };

  const handleLogout = () => {
    socket?.disconnect();
    setSocket(null);
    setUserRole(null);
    setIsLoggedIn(false);
  };

  return (
    <AuthContext.Provider value={{ login: handleLogin, logout: handleLogout }}>
      <SocketContext.Provider value={socket}>
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {!isLoggedIn ? (
              <Stack.Screen name="Login">
                {(props) => (
                  <LoginScreen
                    {...props}
                    onLoginSuccess={(token, role) => handleLogin(token, role)} // 🌟 ส่ง role กลับมาที่ App.js
                  />
                )}
              </Stack.Screen>
            ) : (
              <>
                {userRole === 'relative' && (
                  <Stack.Screen name="RelativeMain" component={TabNavigator} />
                )}
                
                {userRole === 'nurse' && (
                  <Stack.Screen name="NurseMain" component={NurseStackNavigator} />
                )}

                {userRole === 'elderly' && (
                  <Stack.Screen name="ElderlyMain" component={ElderlyScreen} />
                )}

                {(!userRole || userRole === 'admin') && (
                  <Stack.Screen name="FallbackMain" component={TabNavigator} />
                )}
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </SocketContext.Provider>
    </AuthContext.Provider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },
});