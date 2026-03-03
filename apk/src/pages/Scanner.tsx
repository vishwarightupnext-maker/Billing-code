import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  PermissionsAndroid,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  Animated,
  Modal,
} from 'react-native';
import BarcodeScanner from 'react-native-scan-barcode';
import axios from 'axios';
import Sound from 'react-native-sound';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useIsFocused } from "@react-navigation/native";

// 🔊 Setup sound category
Sound.setCategory('Playback');

const Scanner = () => {
  const [torchMode, setTorchMode] = useState<'on' | 'off'>('off');
  const [cameraType, setCameraType] = useState<'front' | 'back'>('back');
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [lastScannedData, setLastScannedData] = useState('');
  const [backendUrl, setBackendUrl] = useState("");

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'success' | 'error'>('success');
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');
  const [scannedType, setScannedType] = useState('');

  const isFocused = useIsFocused();

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadApiUrl = async () => {
        const url = await AsyncStorage.getItem("API_URL");
        if (isActive && url) {
          setBackendUrl(url);
          // console.log("🔗 Loaded API URL:", url);
        }
      };

      loadApiUrl();

      return () => {
        isActive = false;
      };
    }, [])
  );

  // Animation for scanning line
  const scanLineAnim = useState(new Animated.Value(0))[0];
  const successAnim = useState(new Animated.Value(0))[0];
  const modalAnim = useState(new Animated.Value(0))[0];

  // Animate scanning line
  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  // Request camera permission
  useEffect(() => {
    const requestPermission = async () => {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA
        );
        setHasCameraPermission(granted === PermissionsAndroid.RESULTS.GRANTED);
      } else {
        setHasCameraPermission(true);
      }
    };
    requestPermission();
  }, []);

  // Modal animation
  useEffect(() => {
    if (modalVisible) {
      Animated.spring(modalAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();
    } else {
      modalAnim.setValue(0);
    }
  }, [modalVisible]);

  // Success animation
  const playSuccessAnimation = () => {
    setScanSuccess(true);
    Animated.sequence([
      Animated.timing(successAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(800),
      Animated.timing(successAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => setScanSuccess(false));
  };

  // Show modal helper
  const showModal = (
    type: 'success' | 'error',
    title: string,
    message: string,
    barcodeType?: string
  ) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    if (barcodeType) setScannedType(barcodeType);
    setModalVisible(true);
  };

  // Close modal
  const closeModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setModalTitle('');
      setModalMessage('');
      setScannedType('');
    }, 300);
  };

  // 🔍 Barcode scanned handler
  const barcodeReceived = useCallback(
    async (e: { data: string; type: string }) => {
      if (isProcessing) return;

      setIsProcessing(true);

      // 🔹 Extract only value after "-"
      const scannedValue = e.data
        .replace(/^\d+\s*-\s*/, '')  // remove "8 - "
        .trim();                     // 🚨 remove extra spaces



      setLastScannedData(scannedValue);
      // console.log('📦 Scanned:', scannedValue);

      try {
        const payload = { item_code: scannedValue };
        const res = await axios.post(
          `${backendUrl}/barcode/post-scan-product`,
          payload,
          { headers: { 'Content-Type': 'application/json' } }
        );
        // console.log('✅ Scan posted:', payload);
        // console.log('res:', res);

        // 🔊 Play scanner.mp3
        const scanSound = new Sound('scanner.mp3', Sound.MAIN_BUNDLE, (error) => {
          if (error) return console.log('❌ Sound load failed:', error);
          scanSound.play((success) => {
            if (!success) console.log('❌ Sound playback failed');
            else console.log('🔊 Sound played');
          });
        });

        playSuccessAnimation();

        // Show success modal instead of Alert
        showModal(
          'success',
          'Barcode Scanned Successfully',
          scannedValue,
          e.type
        );
      } catch (err: any) {
        console.error('❌ Axios Error:', err.message);
        if (err.response) console.log('📥 Server response:', err.response.data);
        else if (err.request) console.log('❗ No response received');

        // Show error modal instead of Alert
        showModal(
          'error',
          'Scan Failed',
          'Could not process barcode. Please try again.'
        );
      }

      setTimeout(() => setIsProcessing(false), 2000);
    },
    [isProcessing, backendUrl]
  );

  // Flash toggle
  const toggleFlash = () => {
    setTorchMode(torchMode === 'on' ? 'off' : 'on');
  };

  // Camera toggle
  const toggleCamera = () => {
    setCameraType(cameraType === 'back' ? 'front' : 'back');
  };

  if (!hasCameraPermission) {
    return (
      <View style={styles.centered}>
        <Text style={styles.permissionText}>📷 Waiting for camera permission...</Text>
      </View>
    );
  }

  const scanLinePosition = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 250],
  });

  const modalScale = modalAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {/* Scanner */}
      {isFocused && (
        <BarcodeScanner
          onBarCodeRead={barcodeReceived}
          torchMode={torchMode}
          cameraType={cameraType}
          style={{ flex: 1 }}
        />
      )}

      {/* Overlay with scanning frame */}
      <View style={styles.overlay}>
        {/* Top overlay */}
        <View style={styles.overlayTop}>
          <Text style={styles.instructionText}>
            Position barcode within the frame
          </Text>
        </View>

        {/* Middle section with scanning frame */}
        <View style={styles.overlayMiddle}>
          <View style={styles.overlaySide} />

          {/* Scanning Frame */}
          <View style={styles.scanFrame}>
            {/* Corner markers */}
            <View style={[styles.corner, styles.cornerTopLeft]} />
            <View style={[styles.corner, styles.cornerTopRight]} />
            <View style={[styles.corner, styles.cornerBottomLeft]} />
            <View style={[styles.corner, styles.cornerBottomRight]} />

            {/* Animated scanning line */}
            {!isProcessing && (
              <Animated.View
                style={[
                  styles.scanLine,
                  {
                    transform: [{ translateY: scanLinePosition }],
                  },
                ]}
              />
            )}

            {/* Processing indicator */}
            {isProcessing && (
              <View style={styles.processingContainer}>
                <Text style={styles.processingText}>Processing...</Text>
              </View>
            )}
          </View>

          <View style={styles.overlaySide} />
        </View>

        {/* Bottom overlay */}
        <View style={styles.overlayBottom}>
          {lastScannedData ? (
            <View style={styles.lastScannedContainer}>
              <Text style={styles.lastScannedLabel}>Last Scanned:</Text>
              <Text style={styles.lastScannedData}>{lastScannedData}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Success overlay */}
      {scanSuccess && (
        <Animated.View
          style={[
            styles.successOverlay,
            {
              opacity: successAnim,
            },
          ]}
        >
          <View style={styles.successBox}>
            <Text style={styles.successIcon}>✓</Text>
            <Text style={styles.successText}>Scan Successful!</Text>
          </View>
        </Animated.View>
      )}

      {/* Control buttons */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          onPress={toggleFlash}
          style={[styles.controlButton, torchMode === 'on' && styles.controlButtonActive]}
        >
          <Text style={styles.controlIcon}>{torchMode === 'on' ? '🔦' : '💡'}</Text>
          <Text style={styles.controlText}>Flash</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={toggleCamera}
          style={styles.controlButton}
        >
          <Text style={styles.controlIcon}>📷</Text>
          <Text style={styles.controlText}>
            {cameraType === 'back' ? 'Rear' : 'Front'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Result Modal */}
      <Modal
        transparent
        visible={modalVisible}
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.modalContainer,
              {
                transform: [{ scale: modalScale }],
                opacity: modalAnim,
              },
            ]}
          >
            {/* Modal Icon */}
            <View
              style={[
                styles.modalIconContainer,
                modalType === 'success' ? styles.successIconBg : styles.errorIconBg,
              ]}
            >
              <Text style={styles.modalIcon}>
                {modalType === 'success' ? '✓' : '✕'}
              </Text>
            </View>

            {/* Modal Title */}
            <Text style={styles.modalTitle}>{modalTitle}</Text>

            {/* Barcode Type (only for success) */}
            {modalType === 'success' && scannedType && (
              <View style={styles.modalInfoRow}>
                <Text style={styles.modalInfoLabel}>Type:</Text>
                <Text style={styles.modalInfoValue}>{scannedType}</Text>
              </View>
            )}

            {/* Scanned Data */}
            <View style={styles.modalDataContainer}>
              <Text style={styles.modalDataLabel}>
                {modalType === 'success' ? 'Scanned Data:' : 'Error:'}
              </Text>
              <Text
                style={[
                  styles.modalDataValue,
                  modalType === 'error' && styles.modalErrorText,
                ]}
              >
                {modalMessage}
              </Text>
            </View>

            {/* Close Button */}
            <TouchableOpacity
              onPress={closeModal}
              style={[
                styles.modalButton,
                modalType === 'success' ? styles.successButton : styles.errorButton,
              ]}
            >
              <Text style={styles.modalButtonText}>
                {modalType === 'success' ? 'Continue Scanning' : 'Try Again'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
};

export default Scanner;

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  permissionText: {
    color: '#fff',
    fontSize: 16,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
  },
  overlayTop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayMiddle: {
    flexDirection: 'row',
  },
  overlaySide: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  overlayBottom: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  scanFrame: {
    width: 280,
    height: 280,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#00ff00',
    borderWidth: 3,
  },
  cornerTopLeft: {
    top: 0,
    left: 0,
    borderBottomWidth: 0,
    borderRightWidth: 0,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
  },
  cornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  scanLine: {
    position: 'absolute',
    width: '100%',
    height: 2,
    backgroundColor: '#00ff00',
    shadowColor: '#00ff00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  processingContainer: {
    backgroundColor: 'rgba(0, 255, 0, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  processingText: {
    color: '#00ff00',
    fontSize: 16,
    fontWeight: 'bold',
  },
  lastScannedContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    maxWidth: '80%',
  },
  lastScannedLabel: {
    color: '#aaa',
    fontSize: 12,
    marginBottom: 4,
  },
  lastScannedData: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 255, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successBox: {
    backgroundColor: '#00aa00',
    paddingHorizontal: 40,
    paddingVertical: 30,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#00ff00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
  },
  successIcon: {
    fontSize: 48,
    color: '#fff',
    marginBottom: 10,
  },
  successText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  controlButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 80,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  controlButtonActive: {
    backgroundColor: 'rgba(255, 255, 0, 0.3)',
    borderColor: 'rgba(255, 255, 0, 0.5)',
  },
  controlIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  controlText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  successIconBg: {
    backgroundColor: '#00aa00',
  },
  errorIconBg: {
    backgroundColor: '#dc3545',
  },
  modalIcon: {
    fontSize: 40,
    color: '#fff',
    fontWeight: 'bold',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    width: '100%',
  },
  modalInfoLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
    marginRight: 8,
  },
  modalInfoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  modalDataContainer: {
    width: '100%',
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  modalDataLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalDataValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
    lineHeight: 22,
  },
  modalErrorText: {
    color: '#dc3545',
  },
  modalButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  successButton: {
    backgroundColor: '#00aa00',
  },
  errorButton: {
    backgroundColor: '#dc3545',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});