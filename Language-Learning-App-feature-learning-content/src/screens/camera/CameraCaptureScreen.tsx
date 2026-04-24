// Camera Capture Screen - Instagram-style with Text/Object toggle

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PanGestureHandler, State } from 'react-native-gesture-handler';

import { colors, spacing, typography } from '../../theme';
import type { VisionMode } from '../../types/vision.types';
import type { CameraStackParamList } from '../../types/navigation.types';

type CameraNavProp = NativeStackNavigationProp<CameraStackParamList, 'CameraCapture'>;

export function CameraCaptureScreen() {
  const navigation = useNavigation<CameraNavProp>();
  const cameraRef = useRef<CameraView>(null);

  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<VisionMode>('text');
  const [isCapturing, setIsCapturing] = useState(false);

  const handleCapture = async () => {
    if (!cameraRef.current || isCapturing) return;

    setIsCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });

      if (photo?.uri) {
        // For now, navigate with mock data
        // In production, this would upload to Cloud Function
        navigation.navigate('VocabConfirmation', {
          visionResultId: 'mock-result-id',
          suggestions: [
            {
              textNative: mode === 'text' ? 'Restaurant' : 'Chair',
              textTarget: mode === 'text' ? 'Restaurante' : 'Silla',
              type: mode === 'text' ? 'word' as const : 'objectLabel' as const,
              confidence: 0.95,
              source: 'camera' as const,
            },
            {
              textNative: mode === 'text' ? 'Menu' : 'Table',
              textTarget: mode === 'text' ? 'Menú' : 'Mesa',
              type: mode === 'text' ? 'word' as const : 'objectLabel' as const,
              confidence: 0.87,
              source: 'camera' as const,
            },
          ],
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to capture image');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleClose = () => {
    const parent = navigation.getParent();
    if (parent) {
      parent.navigate('Tabs' as never);
      return;
    }
    navigation.dispatch(DrawerActions.closeDrawer());
  };

  // Permission not determined
  if (!permission) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>Loading camera...</Text>
      </View>
    );
  }

  // Permission denied
  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionIcon}>📷</Text>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionText}>
            Verbo needs camera access to help you learn from the world around you.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
            <Text style={styles.closeButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back">
        {/* Header */}
        <SafeAreaView style={styles.overlay}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.headerButton}>
              <Text style={styles.headerButtonText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {mode === 'text' ? 'Text Mode' : 'Object Mode'}
            </Text>
            <View style={styles.headerButton} />
          </View>

          {/* Mode Toggle */}
          <View style={styles.modeToggle}>
            <TouchableOpacity
              style={[styles.modeButton, mode === 'text' && styles.modeButtonActive]}
              onPress={() => setMode('text')}
            >
              <Text style={[styles.modeButtonText, mode === 'text' && styles.modeButtonTextActive]}>
                Text
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeButton, mode === 'object' && styles.modeButtonActive]}
              onPress={() => setMode('object')}
            >
              <Text style={[styles.modeButtonText, mode === 'object' && styles.modeButtonTextActive]}>
                Objects
              </Text>
            </TouchableOpacity>
          </View>

          {/* Capture Hint */}
          <View style={styles.hintContainer}>
            <Text style={styles.hintText}>
              {mode === 'text'
                ? 'Point at signs, menus, or books'
                : 'Point at objects around you'}
            </Text>
          </View>

          {/* Spacer */}
          <View style={styles.spacer} />

          {/* Capture Button */}
          <View style={styles.captureContainer}>
            <TouchableOpacity
              style={[styles.captureButton, isCapturing && styles.captureButtonDisabled]}
              onPress={handleCapture}
              disabled={isCapturing}
            >
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </CameraView>
      {/* Swipe left to exit */}
      <PanGestureHandler
        onHandlerStateChange={(event) => {
          const { state, translationX } = event.nativeEvent;
          if (state === State.END && translationX < -60) {
            handleClose();
          }
        }}
        activeOffsetX={-10}
        failOffsetY={[-20, 20]}
      >
        <View style={styles.exitSwipeZone} />
      </PanGestureHandler>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonText: {
    fontSize: 24,
    color: colors.white,
  },
  headerTitle: {
    ...typography.h4,
    color: colors.white,
  },
  modeToggle: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 4,
    marginTop: spacing.md,
  },
  modeButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 16,
  },
  modeButtonActive: {
    backgroundColor: colors.white,
  },
  modeButtonText: {
    ...typography.bodySemibold,
    color: colors.white,
  },
  modeButtonTextActive: {
    color: colors.black,
  },
  hintContainer: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  hintText: {
    ...typography.body,
    color: colors.white,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  spacer: {
    flex: 1,
  },
  captureContainer: {
    alignItems: 'center',
    paddingBottom: spacing.xxl,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.white,
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.white,
  },
  // Permission styles
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.background,
  },
  permissionIcon: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  permissionTitle: {
    ...typography.h2,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  permissionText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  permissionButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
    marginBottom: spacing.md,
  },
  permissionButtonText: {
    ...typography.button,
    color: colors.textInverse,
  },
  closeButton: {
    padding: spacing.md,
  },
  closeButtonText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  exitSwipeZone: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 24,
    zIndex: 1000,
  },
});
