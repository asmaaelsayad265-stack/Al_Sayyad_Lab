import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

// Components
import Login from './components/Login';
import PatientDashboard from './components/PatientDashboard';
import DoctorDashboard from './components/DoctorDashboard';
import TechnicianDashboard from './components/TechnicianDashboard';
import Header from './components/Header';
import LoadingSpinner from './components/LoadingSpinner';

// Context
import { AuthProvider } from './context/AuthContext';

const theme = createTheme({
    palette: {
        mode: 'light',
        primary: {
            main: '#1976d2',
        },
        secondary: {
            main: '#dc004e',
        },
    },
    typography: {
        fontFamily: '"Cairo", "Roboto", "Helvetica", "Arial", sans-serif',
    },
    direction: 'rtl',
});

function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userRole, setUserRole] = useState(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setUser(user);
                // Get user role from Firestore
                await getUserRole(user.uid);
            } else {
                setUser(null);
                setUserRole(null);
            }
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const getUserRole = async (uid) => {
        try {
            const userDoc = await getDoc(doc(db, 'users', uid));
            if (userDoc.exists()) {
                const userData = userDoc.data();
                setUserRole(userData.role);
            } else {
                setUserRole('patient'); // Default role
            }
        } catch (error) {
            console.error('Error getting user role:', error);
            setUserRole('patient');
        }
    };

    if (loading) {
        return <LoadingSpinner />;
    }

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <AuthProvider>
                <Router>
                    <div className="App" dir="rtl">
                        <Header user={user} userRole={userRole} />
                        <main style={{ paddingTop: '80px' }}>
                            <Routes>
                                <Route
                                    path="/"
                                    element={
                                        user ? (
                                            userRole === 'doctor' ? (
                                                <Navigate to="/doctor" replace />
                                            ) : userRole === 'technician' ? (
                                                <Navigate to="/technician" replace />
                                            ) : (
                                                <Navigate to="/patient" replace />
                                            )
                                        ) : (
                                            <Login />
                                        )
                                    }
                                />
                                <Route path="/patient" element={<PatientDashboard />} />
                                <Route path="/doctor" element={<DoctorDashboard />} />
                                <Route path="/technician" element={<TechnicianDashboard />} />
                            </Routes>
                        </main>
                    </div>
                </Router>
            </AuthProvider>
        </ThemeProvider>
    );
}

export default App;
