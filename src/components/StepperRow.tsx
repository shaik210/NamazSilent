import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Colors, Radius, Spacing} from '../theme';

interface StepperRowProps {
  label: string;
  hint?: string;
  valueText: string;
  onDecrement: () => void;
  onIncrement: () => void;
  canDecrement?: boolean;
  canIncrement?: boolean;
}

export function StepperRow({
  label,
  hint,
  valueText,
  onDecrement,
  onIncrement,
  canDecrement = true,
  canIncrement = true,
}: StepperRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.textCol}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          disabled={!canDecrement}
          onPress={onDecrement}
          style={({pressed}) => [
            styles.btn,
            !canDecrement && styles.btnDisabled,
            pressed && styles.btnPressed,
          ]}>
          <Text style={styles.btnText}>−</Text>
        </Pressable>
        <Text style={styles.value}>{valueText}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          disabled={!canIncrement}
          onPress={onIncrement}
          style={({pressed}) => [
            styles.btn,
            !canIncrement && styles.btnDisabled,
            pressed && styles.btnPressed,
          ]}>
          <Text style={styles.btnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  textCol: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  hint: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.pill,
    padding: 3,
    gap: 4,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  btnPressed: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  btnText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primary,
    lineHeight: 20,
  },
  value: {
    minWidth: 56,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
});
