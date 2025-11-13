import { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, BorderRadius } from '../../styles/design-system';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

export default function PINSetupScreen() {
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [confirmPin, setConfirmPin] = useState(['', '', '', '', '', '']);
  const [step, setStep] = useState<'create' | 'confirm' | 'biometric'>('create');
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  function handlePinChange(index: number, value: string, isConfirm = false) {
    if (value.length > 1) return;

    if (isConfirm) {
      const newPin = [...confirmPin];
      newPin[index] = value;
      setConfirmPin(newPin);

      if (value && index < 5) {
        inputRefs.current[index + 1]?.focus();
      }

      if (newPin.every(digit => digit !== '') && newPin.join('').length === 6) {
        handleConfirmPin(newPin.join(''));
      }
    } else {
      const newPin = [...pin];
      newPin[index] = value;
      setPin(newPin);

      if (value && index < 5) {
        inputRefs.current[index + 1]?.focus();
      }

      if (newPin.every(digit => digit !== '') && newPin.join('').length === 6) {
        setStep('confirm');
        setTimeout(() => {
          setConfirmPin(['', '', '', '', '', '']);
          inputRefs.current[0]?.focus();
        }, 100);
      }
    }
  }

  function handleKeyPress(index: number, key: string, isConfirm = false) {
    const currentPin = isConfirm ? confirmPin : pin;
    if (key === 'Backspace' && !currentPin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  async function handleConfirmPin(confirmedPin: string) {
    const originalPin = pin.join('');
    
    if (originalPin !== confirmedPin) {
      Alert.alert('Error', 'PINs do not match. Please try again.');
      setPin(['', '', '', '', '', '']);
      setConfirmPin(['', '', '', '', '', '']);
      setStep('create');
      inputRefs.current[0]?.focus();
      return;
    }

    // Save PIN
    await SecureStore.setItemAsync('pin', originalPin);

    // Check if biometric is available
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();

    if (hasHardware && isEnrolled) {
      setStep('biometric');
    } else {
      // No biometric available, go to main app
      router.replace('/(tabs)');
    }
  }

  async function handleBiometricSetup(enable: boolean) {
    setBiometricEnabled(enable);
    await SecureStore.setItemAsync('biometricEnabled', enable ? 'true' : 'false');
    router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {step === 'create' && (
          <>
            <Text style={styles.title}>Create PIN</Text>
            <Text style={styles.subtitle}>Enter a 6-digit PIN for quick login</Text>

            <View style={styles.pinContainer}>
              {pin.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref) => (inputRefs.current[index] = ref)}
                  style={styles.pinInput}
                  value={digit}
                  onChangeText={(value) => handlePinChange(index, value)}
                  onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
                  keyboardType="number-pad"
                  maxLength={1}
                  secureTextEntry
                  selectTextOnFocus
                />
              ))}
            </View>
          </>
        )}

        {step === 'confirm' && (
          <>
            <Text style={styles.title}>Confirm PIN</Text>
            <Text style={styles.subtitle}>Re-enter your PIN to confirm</Text>

            <View style={styles.pinContainer}>
              {confirmPin.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref) => (inputRefs.current[index] = ref)}
                  style={styles.pinInput}
                  value={digit}
                  onChangeText={(value) => handlePinChange(index, value, true)}
                  onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key, true)}
                  keyboardType="number-pad"
                  maxLength={1}
                  secureTextEntry
                  selectTextOnFocus
                />
              ))}
            </View>
          </>
        )}

        {step === 'biometric' && (
          <>
            <Text style={styles.title}>Enable Biometric</Text>
            <Text style={styles.subtitle}>
              Use Face ID or Touch ID for faster login
            </Text>

            <View style={styles.biometricContainer}>
              <TouchableOpacity
                style={styles.biometricButton}
                onPress={() => handleBiometricSetup(true)}
              >
                <Text style={styles.biometricButtonText}>Enable</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.skipButton}
                onPress={() => handleBiometricSetup(false)}
              >
                <Text style={styles.skipButtonText}>Skip</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  title: {
    ...Typography.title2,
    color: Colors.label,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...Typography.body,
    color: Colors.secondaryLabel,
    marginBottom: Spacing.xl,
    textAlign: 'center',
  },
  pinContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  pinInput: {
    flex: 1,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.separator,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Typography.title2,
    textAlign: 'center',
    color: Colors.label,
  },
  biometricContainer: {
    gap: Spacing.md,
  },
  biometricButton: {
    backgroundColor: Colors.systemBlue,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  biometricButtonText: {
    ...Typography.headline,
    color: Colors.white,
  },
  skipButton: {
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  skipButtonText: {
    ...Typography.body,
    color: Colors.systemBlue,
  },
});

