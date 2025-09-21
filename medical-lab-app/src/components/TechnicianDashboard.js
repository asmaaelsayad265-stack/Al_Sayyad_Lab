import React, { useState, useEffect } from 'react';
import {
    Container,
    Paper,
    Typography,
    Box,
    Card,
    CardContent,
    Grid,
    TextField,
    Button,
    List,
    ListItem,
    ListItemText,
    Divider,
    Chip,
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    IconButton,
    FormControl,
    InputLabel,
    Select,
    MenuItem
} from '@mui/material';
import {
    Person as PersonIcon,
    Description as DescriptionIcon,
    Upload as UploadIcon,
    Send as SendIcon,
    Refresh as RefreshIcon,
    CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { db, storage } from '../firebase';
import {
    collection,
    query,
    getDocs,
    addDoc,
    updateDoc,
    doc,
    orderBy,
    serverTimestamp,
    where
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const TechnicianDashboard = () => {
    const { user } = useAuth();
    const [tests, setTests] = useState([]);
    const [messages, setMessages] = useState([]);
    const [selectedTest, setSelectedTest] = useState('');
    const [testResult, setTestResult] = useState('');
    const [testFile, setTestFile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        if (user) {
            loadTests();
            loadMessages();
        }
    }, [user]);

    const loadTests = async () => {
        try {
            const testsRef = collection(db, 'tests');
            const q = query(testsRef, where('assignedTechnician', '==', user.email));
            const querySnapshot = await getDocs(q);

            const testsData = [];
            querySnapshot.forEach((doc) => {
                testsData.push({ id: doc.id, ...doc.data() });
            });
            setTests(testsData);
        } catch (error) {
            console.error('Error loading tests:', error);
            setError('حدث خطأ في تحميل التحاليل المكلفة');
        }
    };

    const loadMessages = async () => {
        try {
            const messagesRef = collection(db, 'messages');
            const q = query(messagesRef, orderBy('timestamp', 'desc'));
            const querySnapshot = await getDocs(q);

            const messagesData = [];
            querySnapshot.forEach((doc) => {
                messagesData.push({ id: doc.id, ...doc.data() });
            });
            setMessages(messagesData);
        } catch (error) {
            console.error('Error loading messages:', error);
        }
    };

    const handleFileUpload = async (file) => {
        if (!file) return null;

        try {
            const storageRef = ref(storage, `test-results/${Date.now()}_${file.name}`);
            await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(storageRef);
            return downloadURL;
        } catch (error) {
            console.error('Error uploading file:', error);
            throw new Error('حدث خطأ في رفع الملف');
        }
    };

    const handleUpdateTestResult = async () => {
        if (!selectedTest || !testResult) {
            setError('يرجى اختيار التحليل وإدخال النتيجة');
            return;
        }

        try {
            let fileUrl = null;
            if (testFile) {
                fileUrl = await handleFileUpload(testFile);
            }

            const testRef = doc(db, 'tests', selectedTest);
            await updateDoc(testRef, {
                result: testResult,
                fileUrl: fileUrl,
                status: 'completed',
                completedAt: serverTimestamp(),
                completedBy: user.email
            });

            setSuccess('تم تحديث نتيجة التحليل بنجاح');
            setTestResult('');
            setTestFile(null);
            setSelectedTest('');
            loadTests();
        } catch (error) {
            console.error('Error updating test result:', error);
            setError(error.message || 'حدث خطأ في تحديث نتيجة التحليل');
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'success';
            case 'pending': return 'warning';
            case 'in_progress': return 'info';
            default: return 'default';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'completed': return 'مكتمل';
            case 'pending': return 'في الانتظار';
            case 'in_progress': return 'قيد التنفيذ';
            default: return 'غير محدد';
        }
    };

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                    {error}
                </Alert>
            )}

            {success && (
                <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
                    {success}
                </Alert>
            )}

            <Grid container spacing={3}>
                {/* Assigned Tests */}
                <Grid item xs={12} md={8}>
                    <Card>
                        <CardContent>
                            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                <Typography variant="h6">
                                    التحاليل المكلفة لي
                                </Typography>
                                <Button
                                    startIcon={<RefreshIcon />}
                                    onClick={loadTests}
                                    size="small"
                                >
                                    تحديث
                                </Button>
                            </Box>

                            {tests.length > 0 ? (
                                <List>
                                    {tests.map((test) => (
                                        <ListItem key={test.id}>
                                            <ListItemText
                                                primary={test.name}
                                                secondary={
                                                    <Box>
                                                        <Typography variant="body2">
                                                            المريض: {test.patientName}
                                                        </Typography>
                                                        <Typography variant="body2">
                                                            التاريخ: {test.date}
                                                        </Typography>
                                                        <Typography variant="body2">
                                                            السبب: {test.reason}
                                                        </Typography>
                                                        <Box mt={1}>
                                                            <Chip
                                                                label={getStatusText(test.status)}
                                                                color={getStatusColor(test.status)}
                                                                size="small"
                                                            />
                                                        </Box>
                                                    </Box>
                                                }
                                            />
                                        </ListItem>
                                    ))}
                                </List>
                            ) : (
                                <Typography color="text.secondary" align="center">
                                    لا توجد تحاليل مكلفة
                                </Typography>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Update Test Results */}
                <Grid item xs={12} md={4}>
                    <Card>
                        <CardContent>
                            <Typography variant="h6" gutterBottom>
                                تحديث نتيجة تحليل
                            </Typography>

                            <FormControl fullWidth margin="normal">
                                <InputLabel>اختر التحليل</InputLabel>
                                <Select
                                    value={selectedTest}
                                    onChange={(e) => setSelectedTest(e.target.value)}
                                >
                                    {tests
                                        .filter(test => test.status !== 'completed')
                                        .map((test) => (
                                            <MenuItem key={test.id} value={test.id}>
                                                {test.name} - {test.patientName}
                                            </MenuItem>
                                        ))}
                                </Select>
                            </FormControl>

                            <TextField
                                fullWidth
                                multiline
                                rows={3}
                                label="النتيجة"
                                value={testResult}
                                onChange={(e) => setTestResult(e.target.value)}
                                margin="normal"
                                required
                            />

                            <Button
                                variant="outlined"
                                component="label"
                                startIcon={<UploadIcon />}
                                sx={{ mb: 2 }}
                            >
                                رفع ملف (PDF/صورة)
                                <input
                                    type="file"
                                    hidden
                                    accept=".pdf,image/*"
                                    onChange={(e) => setTestFile(e.target.files[0])}
                                />
                            </Button>

                            {testFile && (
                                <Typography variant="body2" sx={{ mb: 2 }}>
                                    الملف المختار: {testFile.name}
                                </Typography>
                            )}

                            <Button
                                fullWidth
                                variant="contained"
                                onClick={handleUpdateTestResult}
                                disabled={!selectedTest || !testResult}
                            >
                                تحديث النتيجة
                            </Button>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Messages */}
                <Grid item xs={12}>
                    <Card>
                        <CardContent>
                            <Typography variant="h6" gutterBottom>
                                الرسائل والاستفسارات
                            </Typography>

                            {messages.length > 0 ? (
                                <List>
                                    {messages.map((message) => (
                                        <ListItem key={message.id}>
                                            <ListItemText
                                                primary={message.message}
                                                secondary={
                                                    <Box>
                                                        <Typography variant="body2">
                                                            المريض: {message.patientName}
                                                        </Typography>
                                                        <Typography variant="body2">
                                                            {message.timestamp?.toDate?.()?.toLocaleString('ar-EG') || 'غير محدد'}
                                                        </Typography>
                                                        <Chip
                                                            label={message.status === 'pending' ? 'في الانتظار' : 'تم الرد'}
                                                            color={message.status === 'pending' ? 'warning' : 'success'}
                                                            size="small"
                                                        />
                                                    </Box>
                                                }
                                            />
                                        </ListItem>
                                    ))}
                                </List>
                            ) : (
                                <Typography color="text.secondary" align="center">
                                    لا توجد رسائل
                                </Typography>
                            )}
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Container>
    );
};

export default TechnicianDashboard;
