import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import BarcodeScanner from 'react-native-scan-barcode';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Sound from 'react-native-sound';

const ScannerConnect: React.FC = () => {
  const [isScanning, setIsScanning] = useState(true);
  const [isTesting, setIsTesting] = useState(false);
  const [scannedData, setScannedData] = useState<string>('');
  const [successSound, setSuccessSound] = useState<Sound | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [storedApiUrl, setStoredApiUrl] = useState<string>('');
  const [connectionTimestamp, setConnectionTimestamp] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkExistingConnection();
    
    // Load success sound
    const sound = new Sound('success.mp3', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('Failed to load sound', error);
      }
    });
    setSuccessSound(sound);

    return () => {
      sound?.release();
    };
  }, []);

  const checkExistingConnection = async () => {
    try {
      const apiUrl = await AsyncStorage.getItem('API_URL');
      const timestamp = await AsyncStorage.getItem('API_URL_TIMESTAMP');
      
      if (apiUrl) {
        setStoredApiUrl(apiUrl);
        setConnectionTimestamp(timestamp || '');
        setIsConnected(true);
      }
    } catch (error) {
      console.error('Error checking connection:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const playSuccessSound = () => {
    if (successSound) {
      successSound.play((success) => {
        if (!success) {
          console.log('Sound playback failed');
        }
      });
    }
  };

  const validateUrl = (url: string): boolean => {
    const urlPattern = /^https?:\/\/.+/i;
    return urlPattern.test(url);
  };

  const testConnection = async (apiUrl: string): Promise<boolean> => {
    try {
      const response = await axios.get(apiUrl, {
        timeout: 10000,
        validateStatus: (status) => status < 500,
      });
      return response.status >= 200 && response.status < 400;
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  };

  const storeApiUrl = async (url: string) => {
    try {
      const timestamp = new Date().toISOString();
      await AsyncStorage.setItem('API_URL', url);
      await AsyncStorage.setItem('API_URL_TIMESTAMP', timestamp);
      setStoredApiUrl(url);
      setConnectionTimestamp(timestamp);
      return true;
    } catch (error) {
      console.error('Storage failed:', error);
      return false;
    }
  };

  const handleDisconnect = () => {
    Alert.alert(
      'Disconnect',
      'Are you sure you want to disconnect and scan a new QR code?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('API_URL');
              await AsyncStorage.removeItem('API_URL_TIMESTAMP');
              setIsConnected(false);
              setStoredApiUrl('');
              setConnectionTimestamp('');
              setIsScanning(true);
            } catch (error) {
              console.error('Error disconnecting:', error);
            }
          },
        },
      ]
    );
  };

  const formatDate = (isoString: string): string => {
    if (!isoString) return 'Unknown';
    const date = new Date(isoString);
    return date.toLocaleString();
  };

  const handleBarCodeScanned = async ({ data, type }: { data: string; type: string }) => {
    if (!isScanning || isTesting) return;

    setIsScanning(false);
    setScannedData(data);

    // Validate if scanned data is a valid HTTP/HTTPS URL
    if (!validateUrl(data)) {
      Alert.alert(
        'Invalid QR Code',
        'The scanned QR code does not contain a valid HTTP/HTTPS URL.',
        [
          {
            text: 'Scan Again',
            onPress: () => {
              setScannedData('');
              setIsScanning(true);
            },
          },
        ]
      );
      return;
    }

    setIsTesting(true);

    try {
      // Test connection to the API
      const isConnectedResult = await testConnection(data);

      if (isConnectedResult) {
        // Store the API URL
        const stored = await storeApiUrl(data);

        if (stored) {
          playSuccessSound();
          setIsConnected(true);
          setIsTesting(false);
          Alert.alert(
            'Connection Successful! ✓',
            `API URL: ${data}\n\nThe connection has been tested and saved successfully.`,
            [
              {
                text: 'OK',
              },
            ]
          );
        } else {
          throw new Error('Failed to store API URL');
        }
      } else {
        Alert.alert(
          'Connection Failed',
          `Unable to connect to the API at:\n${data}\n\nPlease check the URL and try again.`,
          [
            {
              text: 'Scan Again',
              onPress: () => {
                setScannedData('');
                setIsScanning(true);
                setIsTesting(false);
              },
            },
          ]
        );
      }
    } catch (error) {
      Alert.alert(
        'Error',
        'An error occurred while testing the connection. Please try again.',
        [
          {
            text: 'Scan Again',
            onPress: () => {
              setScannedData('');
              setIsScanning(true);
              setIsTesting(false);
            },
          },
        ]
      );
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  // Show success page if already connected
  if (isConnected) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        
        <View style={styles.successContainer}>
          <View style={styles.successIconContainer}>
            <Text style={styles.successIcon}>✓</Text>
          </View>
          
          <Text style={styles.successTitle}>Connected Successfully!</Text>
          <Text style={styles.successSubtitle}>Your scanner is ready to use</Text>
          
          <View style={styles.connectionInfoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>API URL:</Text>
              <Text style={styles.infoValue} numberOfLines={2}>
                {storedApiUrl}
              </Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Connected At:</Text>
              <Text style={styles.infoValue}>
                {formatDate(connectionTimestamp)}
              </Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Status:</Text>
              <View style={styles.statusBadge}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Active</Text>
              </View>
            </View>
          </View>
          
          <TouchableOpacity
            style={styles.disconnectButton}
            onPress={handleDisconnect}
          >
            <Text style={styles.disconnectButtonText}>Disconnect & Scan New</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.testButton}
            onPress={async () => {
              setIsTesting(true);
              const result = await testConnection(storedApiUrl);
              setIsTesting(false);
              Alert.alert(
                result ? 'Connection Active' : 'Connection Failed',
                result 
                  ? 'The API connection is working properly.' 
                  : 'Unable to reach the API. Please check your connection.',
                [{ text: 'OK' }]
              );
            }}
          >
            {isTesting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.testButtonText}>Test Connection</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Show scanner page if not connected
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      <View style={styles.header}>
        <Text style={styles.headerText}>Scan QR Code Connect Your Scanner</Text>
        <Text style={styles.subHeaderText}>
          Point your camera at the QR code
        </Text>
      </View>

      <View style={styles.scannerContainer}>
        {isScanning && !isTesting ? (
          <BarcodeScanner
            onBarCodeRead={handleBarCodeScanned}
            style={styles.scanner}
            torchMode="off"
            cameraType="back"
          />
        ) : (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4CAF50" />
            <Text style={styles.loadingText}>
              {isTesting ? 'Testing connection...' : 'Processing...'}
            </Text>
          </View>
        )}

        {/* Scanner Frame Overlay */}
        <View style={styles.overlay}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
        </View>
      </View>

      {scannedData && !isTesting && (
        <View style={styles.resultContainer}>
          <Text style={styles.resultLabel}>Scanned URL:</Text>
          <Text style={styles.resultText} numberOfLines={2}>
            {scannedData}
          </Text>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Scan a QR code containing your API endpoint URL
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  header: {
    paddingTop: hp('6%'),
    paddingBottom: hp('3%'),
    paddingHorizontal: wp('5%'),
    backgroundColor: '#1a1a1a',
  },
  headerText: {
    fontSize: wp('6%'),
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: hp('1%'),
  },
  subHeaderText: {
    fontSize: wp('3.5%'),
    color: '#aaa',
  },
  scannerContainer: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanner: {
    width: wp('100%'),
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  scanFrame: {
    width: wp('70%'),
    height: wp('70%'),
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: wp('8%'),
    height: wp('8%'),
    borderColor: '#4CAF50',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    marginTop: hp('2%'),
    color: '#fff',
    fontSize: wp('4%'),
  },
  resultContainer: {
    padding: wp('5%'),
    backgroundColor: '#1a1a1a',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  resultLabel: {
    fontSize: wp('3.5%'),
    color: '#aaa',
    marginBottom: hp('0.5%'),
  },
  resultText: {
    fontSize: wp('3.8%'),
    color: '#4CAF50',
    fontWeight: '600',
  },
  footer: {
    padding: wp('5%'),
    backgroundColor: '#1a1a1a',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  footerText: {
    fontSize: wp('3.5%'),
    color: '#888',
    textAlign: 'center',
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: wp('8%'),
  },
  successIconContainer: {
    width: wp('25%'),
    height: wp('25%'),
    borderRadius: wp('12.5%'),
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp('3%'),
  },
  successIcon: {
    fontSize: wp('15%'),
    color: '#fff',
    fontWeight: 'bold',
  },
  successTitle: {
    fontSize: wp('6.5%'),
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: hp('1%'),
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: wp('4%'),
    color: '#aaa',
    marginBottom: hp('4%'),
    textAlign: 'center',
  },
  connectionInfoCard: {
    width: '100%',
    backgroundColor: '#1a1a1a',
    borderRadius: wp('3%'),
    padding: wp('5%'),
    marginBottom: hp('3%'),
    borderWidth: 1,
    borderColor: '#333',
  },
  infoRow: {
    marginVertical: hp('1%'),
  },
  infoLabel: {
    fontSize: wp('3.5%'),
    color: '#888',
    marginBottom: hp('0.5%'),
  },
  infoValue: {
    fontSize: wp('4%'),
    color: '#fff',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: hp('1%'),
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp('0.5%'),
  },
  statusDot: {
    width: wp('2.5%'),
    height: wp('2.5%'),
    borderRadius: wp('1.25%'),
    backgroundColor: '#4CAF50',
    marginRight: wp('2%'),
  },
  statusText: {
    fontSize: wp('4%'),
    color: '#4CAF50',
    fontWeight: '600',
  },
  disconnectButton: {
    width: '100%',
    backgroundColor: '#dc3545',
    paddingVertical: hp('2%'),
    borderRadius: wp('2.5%'),
    alignItems: 'center',
    marginBottom: hp('2%'),
  },
  disconnectButtonText: {
    fontSize: wp('4.5%'),
    color: '#fff',
    fontWeight: '600',
  },
  testButton: {
    width: '100%',
    backgroundColor: '#2a2a2a',
    paddingVertical: hp('2%'),
    borderRadius: wp('2.5%'),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  testButtonText: {
    fontSize: wp('4.5%'),
    color: '#4CAF50',
    fontWeight: '600',
  },
});

export default ScannerConnect;