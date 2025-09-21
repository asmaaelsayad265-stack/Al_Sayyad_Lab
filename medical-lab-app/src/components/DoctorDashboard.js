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
    MenuItem,
    Tabs,
    Tab
} from '@mui/material';
import {
    Person as PersonIcon,
    Description as DescriptionIcon,
    Message as MessageIcon,
    Upload as UploadIcon,
    Send as SendIcon,
    Refresh as RefreshIcon,
    Reply as ReplyIcon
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

const DoctorDashboard = () => {
    const { user } = useAuth();
    const [patients, setPatients] = useState([]);
    const [tests, setTests] = useState([]);
    const [messages, setMessages] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState('');
    const [testName, setTestName] = useState('');
    const [testReason, setTestReason] = useState('');
    const [testResult, setTestResult] = useState('');
    const [testFile, setTestFile] = useState(null);
    const [replyMessage, setReplyMessage] = useState('');
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [activeTab, setActiveTab] = useState(0);
    const [replyDialogOpen, setReplyDialogOpen] = useState(false);

    useEffect(() => {
        if (user) {
            loadPatients();
            loadTests();
            loadMessages();
        }
    }, [user]);

    const loadPatients = async () => {
        try {
            const patientsRef = collection(db, 'patients');
            const querySnapshot = await getDocs(patientsRef);

            const patientsData = [];
            querySnapshot.forEach((doc) => {
                patientsData.push({ id: doc.id, ...doc.data() });
            });
            setPatients(patientsData);
        } catch (error) {
            console.error('Error loading patients:', error);
            setError('حدث خطأ في تحميل بيانات المرضى');
        }
    };

    const loadTests = async () => {
        try {
            const testsRef = collection(db, 'tests');
            const querySnapshot = await getDocs(testsRef);

            const testsData = [];
            querySnapshot.forEach((doc) => {
                testsData.push({ id: doc.id, ...doc.data() });
            });
            setTests(testsData);
        } catch (error) {
            console.error('Error loading tests:', error);
            setError('حدث خطأ في تحميل نتائج التحاليل');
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

    const handleSaveTestResult = async () => {
        if (!selectedPatient || !testName || !testReason) {
            setError('يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        try {
            let fileUrl = null;
            if (testFile) {
                fileUrl = await handleFileUpload(testFile);
            }

            const patient = patients.find(p => p.id === selectedPatient);

            await addDoc(collection(db, 'tests'), {
                patientId: selectedPatient,
                patientEmail: patient.email,
                patientName: patient.name,
                name: testName,
                reason: testReason,
                result: testResult,
                fileUrl: fileUrl,
                status: 'completed',
                date: new Date().toISOString().split('T')[0],
                uploadedBy: user.email,
                timestamp: serverTimestamp()
            });

            setSuccess('تم حفظ نتيجة التحليل بنجاح');
            setTestName('');
            setTestReason('');
            setTestResult('');
            setTestFile(null);
            setSelectedPatient('');
            loadTests();
        } catch (error) {
            console.error('Error saving test result:', error);
            setError(error.message || 'حدث خطأ في حفظ نتيجة التحليل');
        }
    };

    const handleReplyToMessage = async () => {
        if (!replyMessage.trim() || !selectedMessage) return;

        try {
            await addDoc(collection(db, 'messages'), {
                originalMessageId: selectedMessage.id,
                patientEmail: selectedMessage.patientEmail,
                patientName: selectedMessage.patientName,
                message: replyMessage,
                type: 'doctor_reply',
                timestamp: serverTimestamp(),
                status: 'replied'
            });

            // Update original message status
            await updateDoc(doc(db, 'messages', selectedMessage.id), {
                status: 'replied'
            });

            setSuccess('تم إرسال الرد بنجاح');
            setReplyMessage('');
            setReplyDialogOpen(false);
            setSelectedMessage(null);
            loadMessages();
        } catch (error) {
            console.error('Error sending reply:', error);
            setError('حدث خطأ في إرسال الرد');
        }
    };

    const openReplyDialog = (message) => {
        setSelectedMessage(message);
        setReplyDialogOpen(true);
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

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
                <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
                    <Tab label="المرضى والتحاليل" />
                    <Tab label="رفع نتائج التحاليل" />
                    <Tab label="الرسائل والاستفسارات" />
                </Tabs>
            </Box>

            {/* Patients and Tests Tab */}
            {activeTab === 0 && (
                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                        <Card>
                            <CardContent>
                                <Typography variant="h6" gutterBottom>
                                    المرضى المسجلين
                                </Typography>
                                {patients.length > 0 ? (
                                    <List>
                                        {patients.map((patient) => (
                                            <ListItem key={patient.id}>
                                                <ListItemText
                                                    primary={patient.name}
                                                    secondary={patient.email}
                                                />
                                            </ListItem>
                                        ))}
                                    </List>
                                ) : (
                                    <Typography color="text.secondary">
                                        لا يوجد مرضى مسجلين
                                    </Typography>
                                )}
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} md={6}>
                        <Card>
                            <CardContent>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                    <Typography variant="h6">
                                        نتائج التحاليل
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
                                                            <Chip
                                                                label={getStatusText(test.status)}
                                                                color={getStatusColor(test.status)}
                                                                size="small"
                                                            />
                                                        </Box>
                                                    }
                                                />
                                            </ListItem>
                                        ))}
                                    </List>
                                ) : (
                                    <Typography color="text.secondary">
                                        لا توجد نتائج تحاليل
                                    </Typography>
                                )}
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            )}

            {/* Upload Test Results Tab */}
            {activeTab === 1 && (
                <Card>
                    <CardContent>
                        <Typography variant="h6" gutterBottom>
                            رفع نتيجة تحليل جديدة
                        </Typography>

                        <Grid container spacing={3}>
                            <Grid item xs={12} md={6}>
                                <FormControl fullWidth margin="normal">
                                    <InputLabel>اختر المريض</InputLabel>
                                    <Select
                                        value={selectedPatient}
                                        onChange={(e) => setSelectedPatient(e.target.value)}
                                    >
                                        {patients.map((patient) => (
                                            <MenuItem key={patient.id} value={patient.id}>
                                                {patient.name} - {patient.email}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="اسم التحليل"
                                    value={testName}
                                    onChange={(e) => setTestName(e.target.value)}
                                    margin="normal"
                                    required
                                />
                            </Grid>

                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="سبب التحليل"
                                    value={testReason}
                                    onChange={(e) => setTestReason(e.target.value)}
                                    margin="normal"
                                    required
                                />
                            </Grid>

                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    multiline
                                    rows={3}
                                    label="النتيجة (اختياري)"
                                    value={testResult}
                                    onChange={(e) => setTestResult(e.target.value)}
                                    margin="normal"
                                />
                            </Grid>

                            <Grid item xs={12}>
                                <Button
                                    variant="outlined"
                                    component="label"
                                    startIcon={<UploadIcon />}
                                >
                                    اختر ملف (PDF/صورة)
                                    <input
                                        type="file"
                                        hidden
                                        accept=".pdf,image/*"
                                        onChange={(e) => setTestFile(e.target.files[0])}
                                    />
                                </Button>
                                {testFile && (
                                    <Typography variant="body2" sx={{ mt: 1 }}>
                                        الملف المختار: {testFile.name}
                                    </Typography>
                                )}
                            </Grid>

                            <Grid item xs={12}>
                                <Button
                                    variant="contained"
                                    onClick={handleSaveTestResult}
                                    disabled={!selectedPatient || !testName || !testReason}
                                >
                                    حفظ نتيجة التحليل
                                </Button>
                            </Grid>
                        </Grid>
                    </CardContent>
                </Card>
            )}

            {/* Messages Tab */}
            {activeTab === 2 && (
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
                                                    <Box mt={1}>
                                                        <Chip
                                                            label={message.status === 'pending' ? 'في الانتظار' : 'تم الرد'}
                                                            color={message.status === 'pending' ? 'warning' : 'success'}
                                                            size="small"
                                                        />
                                                        {message.status === 'pending' && (
                                                            <Button
                                                                size="small"
                                                                startIcon={<ReplyIcon />}
                                                                onClick={() => openReplyDialog(message)}
                                                                sx={{ ml: 1 }}
                                                            >
                                                                رد
                                                            </Button>
                                                        )}
                                                    </Box>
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
            )}

            {/* Reply Dialog */}
            <Dialog open={replyDialogOpen} onClose={() => setReplyDialogOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>الرد على الاستفسار</DialogTitle>
                <DialogContent>
                    <TextField
                        fullWidth
                        multiline
                        rows={4}
                        label="اكتب ردك هنا..."
                        value={replyMessage}
                        onChange={(e) => setReplyMessage(e.target.value)}
                        margin="normal"
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setReplyDialogOpen(false)}>
                        إلغاء
                    </Button>
                    <Button
                        onClick={handleReplyToMessage}
                        variant="contained"
                        disabled={!replyMessage.trim()}
                    >
                        إرسال الرد
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
};

export default DoctorDashboard;
