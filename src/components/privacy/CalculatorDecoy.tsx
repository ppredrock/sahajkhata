/**
 * CalculatorDecoy - A fully working calculator that acts as a decoy
 *
 * Standard calculator UI with dark theme that performs real arithmetic.
 * Secret unlock: Long-press "=" for 3 seconds OR type the PIN followed by "=" to unlock.
 * When unlocked, calls the onUnlock callback to navigate to the real app.
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Vibration,
} from 'react-native';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { fontFamily, fontWeight } from '@/src/theme/typography';
import { verifyPIN, hasPIN } from '@/src/services/authService';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface CalculatorDecoyProps {
  /** Called when the secret unlock is triggered */
  onUnlock: () => void;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BUTTON_SIZE = Math.floor((SCREEN_WIDTH - spacing.md * 2 - spacing.sm * 3) / 4);
const LONG_PRESS_DURATION = 3000; // 3 seconds for long-press unlock

// Calculator colors (dark theme)
const CALC_COLORS = {
  background: '#1C1C1E',
  display: '#1C1C1E',
  displayText: '#FFFFFF',
  numberButton: '#333333',
  numberText: '#FFFFFF',
  operatorButton: '#FF9F0A',
  operatorText: '#FFFFFF',
  functionButton: '#A5A5A5',
  functionText: '#1C1C1E',
  equalButton: '#FF9F0A',
  equalText: '#FFFFFF',
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CalculatorDecoy({ onUnlock }: CalculatorDecoyProps) {
  const [display, setDisplay] = useState('0');
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [inputSequence, setInputSequence] = useState('');
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --------------------------------------------------
  // Calculator logic
  // --------------------------------------------------

  const handleNumberPress = useCallback(
    (num: string) => {
      // Track input sequence for PIN detection
      setInputSequence((prev) => prev + num);

      if (waitingForOperand) {
        setDisplay(num);
        setWaitingForOperand(false);
      } else {
        setDisplay((prev) => (prev === '0' ? num : prev + num));
      }
    },
    [waitingForOperand],
  );

  const handleDecimalPress = useCallback(() => {
    setInputSequence((prev) => prev + '.');

    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }

    if (!display.includes('.')) {
      setDisplay((prev) => prev + '.');
    }
  }, [display, waitingForOperand]);

  const calculate = useCallback(
    (firstVal: number, secondVal: number, op: string): number => {
      switch (op) {
        case '+':
          return firstVal + secondVal;
        case '-':
          return firstVal - secondVal;
        case '×':
          return firstVal * secondVal;
        case '÷':
          return secondVal !== 0 ? firstVal / secondVal : 0;
        default:
          return secondVal;
      }
    },
    [],
  );

  const handleOperatorPress = useCallback(
    (op: string) => {
      const currentValue = parseFloat(display);

      // Reset PIN sequence on operator press (except for tracking)
      setInputSequence('');

      if (previousValue !== null && !waitingForOperand && operator) {
        const result = calculate(previousValue, currentValue, operator);
        const resultStr = formatCalcResult(result);
        setDisplay(resultStr);
        setPreviousValue(result);
      } else {
        setPreviousValue(currentValue);
      }

      setOperator(op);
      setWaitingForOperand(true);
    },
    [display, previousValue, operator, waitingForOperand, calculate],
  );

  const handleEquals = useCallback(async () => {
    // Check if the input sequence is a valid PIN
    const pinCandidate = inputSequence;

    if (pinCandidate.length >= 4 && pinCandidate.length <= 6) {
      const pinExists = await hasPIN();
      if (pinExists) {
        const isValid = await verifyPIN(pinCandidate);
        if (isValid) {
          Vibration.vibrate(100);
          onUnlock();
          return;
        }
      }
    }

    // Regular equals operation
    const currentValue = parseFloat(display);

    if (previousValue !== null && operator) {
      const result = calculate(previousValue, currentValue, operator);
      const resultStr = formatCalcResult(result);
      setDisplay(resultStr);
      setPreviousValue(null);
      setOperator(null);
      setWaitingForOperand(true);
    }

    // Reset input sequence after equals
    setInputSequence('');
  }, [display, previousValue, operator, inputSequence, calculate, onUnlock]);

  const handleClear = useCallback(() => {
    setDisplay('0');
    setInputSequence('');
  }, []);

  const handleAllClear = useCallback(() => {
    setDisplay('0');
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setInputSequence('');
  }, []);

  const handlePercentage = useCallback(() => {
    const currentValue = parseFloat(display);
    const result = currentValue / 100;
    setDisplay(formatCalcResult(result));
    setInputSequence('');
  }, [display]);

  const handleToggleSign = useCallback(() => {
    const currentValue = parseFloat(display);
    setDisplay(formatCalcResult(-currentValue));
    setInputSequence('');
  }, [display]);

  // --------------------------------------------------
  // Long-press unlock on "="
  // --------------------------------------------------

  const handleEqualsLongPressIn = useCallback(() => {
    longPressTimer.current = setTimeout(() => {
      Vibration.vibrate(100);
      onUnlock();
    }, LONG_PRESS_DURATION);
  }, [onUnlock]);

  const handleEqualsLongPressOut = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  // --------------------------------------------------
  // Render helpers
  // --------------------------------------------------

  const renderButton = (
    label: string,
    onPress: () => void,
    bgColor: string,
    textColor: string,
    flex?: number,
    onPressIn?: () => void,
    onPressOut?: () => void,
  ) => (
    <TouchableOpacity
      key={label}
      style={[
        styles.button,
        { backgroundColor: bgColor },
        flex ? { flex: flex, width: 'auto' as any } : { width: BUTTON_SIZE, height: BUTTON_SIZE },
      ]}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      activeOpacity={0.6}
      accessibilityLabel={label}
      accessibilityRole="button"
    >
      <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
    </TouchableOpacity>
  );

  // Determine display font size based on content length
  const displayFontSize =
    display.length > 9 ? 36 : display.length > 6 ? 48 : 64;

  return (
    <View style={styles.container}>
      {/* Display */}
      <View style={styles.displayContainer}>
        <Text
          style={[styles.displayText, { fontSize: displayFontSize }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {display}
        </Text>
      </View>

      {/* Button grid */}
      <View style={styles.buttonsContainer}>
        {/* Row 1: AC, ±, %, ÷ */}
        <View style={styles.row}>
          {renderButton('AC', handleAllClear, CALC_COLORS.functionButton, CALC_COLORS.functionText)}
          {renderButton('±', handleToggleSign, CALC_COLORS.functionButton, CALC_COLORS.functionText)}
          {renderButton('%', handlePercentage, CALC_COLORS.functionButton, CALC_COLORS.functionText)}
          {renderButton(
            '÷',
            () => handleOperatorPress('÷'),
            operator === '÷' && waitingForOperand
              ? CALC_COLORS.operatorText
              : CALC_COLORS.operatorButton,
            operator === '÷' && waitingForOperand
              ? CALC_COLORS.operatorButton
              : CALC_COLORS.operatorText,
          )}
        </View>

        {/* Row 2: 7, 8, 9, × */}
        <View style={styles.row}>
          {renderButton('7', () => handleNumberPress('7'), CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton('8', () => handleNumberPress('8'), CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton('9', () => handleNumberPress('9'), CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton(
            '×',
            () => handleOperatorPress('×'),
            operator === '×' && waitingForOperand
              ? CALC_COLORS.operatorText
              : CALC_COLORS.operatorButton,
            operator === '×' && waitingForOperand
              ? CALC_COLORS.operatorButton
              : CALC_COLORS.operatorText,
          )}
        </View>

        {/* Row 3: 4, 5, 6, - */}
        <View style={styles.row}>
          {renderButton('4', () => handleNumberPress('4'), CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton('5', () => handleNumberPress('5'), CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton('6', () => handleNumberPress('6'), CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton(
            '-',
            () => handleOperatorPress('-'),
            operator === '-' && waitingForOperand
              ? CALC_COLORS.operatorText
              : CALC_COLORS.operatorButton,
            operator === '-' && waitingForOperand
              ? CALC_COLORS.operatorButton
              : CALC_COLORS.operatorText,
          )}
        </View>

        {/* Row 4: 1, 2, 3, + */}
        <View style={styles.row}>
          {renderButton('1', () => handleNumberPress('1'), CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton('2', () => handleNumberPress('2'), CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton('3', () => handleNumberPress('3'), CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton(
            '+',
            () => handleOperatorPress('+'),
            operator === '+' && waitingForOperand
              ? CALC_COLORS.operatorText
              : CALC_COLORS.operatorButton,
            operator === '+' && waitingForOperand
              ? CALC_COLORS.operatorButton
              : CALC_COLORS.operatorText,
          )}
        </View>

        {/* Row 5: 0 (wide), ., = */}
        <View style={styles.row}>
          <TouchableOpacity
            style={[
              styles.button,
              styles.zeroButton,
              { backgroundColor: CALC_COLORS.numberButton },
            ]}
            onPress={() => handleNumberPress('0')}
            activeOpacity={0.6}
            accessibilityLabel="0"
            accessibilityRole="button"
          >
            <Text style={[styles.buttonText, styles.zeroText, { color: CALC_COLORS.numberText }]}>
              0
            </Text>
          </TouchableOpacity>
          {renderButton('.', handleDecimalPress, CALC_COLORS.numberButton, CALC_COLORS.numberText)}
          {renderButton(
            '=',
            handleEquals,
            CALC_COLORS.equalButton,
            CALC_COLORS.equalText,
            undefined,
            handleEqualsLongPressIn,
            handleEqualsLongPressOut,
          )}
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatCalcResult(value: number): string {
  if (!Number.isFinite(value)) return 'Error';

  // Limit to reasonable decimal places
  const str = value.toString();
  if (str.length > 12) {
    return parseFloat(value.toPrecision(10)).toString();
  }
  return str;
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CALC_COLORS.background,
    justifyContent: 'flex-end',
    paddingBottom: spacing.xl,
  },
  displayContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  displayText: {
    color: CALC_COLORS.displayText,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: 64,
  },
  buttonsContainer: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.medium,
    fontSize: 28,
  },
  zeroButton: {
    width: BUTTON_SIZE * 2 + spacing.sm,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'flex-start',
    paddingLeft: BUTTON_SIZE * 0.35,
  },
  zeroText: {
    textAlign: 'left',
  },
});

export default CalculatorDecoy;
