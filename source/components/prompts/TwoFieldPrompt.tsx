import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Input, Modal, Text } from "@ui-kitten/components";
import { useKeyboardSize } from "../../hooks/keyboard";

interface TwoFieldPromptProps {
    cancelable?: boolean;
    cancelText?: string;
    onCancel?: () => void;
    onSubmit: (currentPassword: string, newPassword: string) => void;
    placeholderCurrent?: string;
    placeholderNew?: string;
    prompt: string; // titre affiché dans le header
    submitText?: string;
    visible: boolean;
}

const NOOP = () => {};

const styles = StyleSheet.create({
    cancelButton: {
        marginTop: 6
    },
    card: {
        flex: 1,
        flexDirection: "column",
        justifyContent: "flex-start",
        alignItems: "stretch"
    },
    fieldContainer: {
        paddingHorizontal: 12
    },
    footerLayout: {},
    headerLayout: {
        flex: 1,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center"
    },
    input: {
        width: 200
    },
    promptText: {
        marginTop: 12
    }
});

function ModalContent(props: TwoFieldPromptProps) {
    const {
        cancelable = false,
        cancelText = "Cancel",
        onCancel = NOOP,
        onSubmit,
        placeholderCurrent = "Current password",
        placeholderNew = "New password",
        prompt,
        submitText = "Submit"
    } = props;

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const keyboardSize = useKeyboardSize();

    const handleSubmission = useCallback(() => {
        onSubmit(currentPassword, newPassword);
        setCurrentPassword("");
        setNewPassword("");
    }, [onSubmit, currentPassword, newPassword]);

    const renderHeader = useCallback(
        (headerProps: Record<string, unknown>) => (
            <View {...headerProps} style={[headerProps.style, styles.headerLayout]}>
                <Text category="s1" style={styles.promptText}>
                    {prompt}
                </Text>
            </View>
        ),
        [prompt]
    );

    const renderFooter = useCallback(
        (footerProps: Record<string, unknown>) => (
            <View {...footerProps} style={[footerProps.style, styles.footerLayout]}>
                <Button
                    disabled={currentPassword.trim().length <= 0 || newPassword.length <= 0}
                    onPress={handleSubmission}
                    status="success"
                >
                    {submitText}
                </Button>
                {cancelable && (
                    <Button
                        appearance="ghost"
                        onPress={onCancel}
                        size="small"
                        status="basic"
                        style={styles.cancelButton}
                    >
                        {cancelText}
                    </Button>
                )}
            </View>
        ),
        [
            cancelable,
            cancelText,
            handleSubmission,
            onCancel,
            submitText,
            currentPassword,
            newPassword
        ]
    );

    return (
        <Card
            disabled
            footer={renderFooter}
            header={renderHeader}
            style={[
                styles.card,
                {
                    marginBottom: keyboardSize
                }
            ]}
        >
            <View style={styles.fieldContainer}>
                <Input
                    autoCapitalize="none"
                    autoComplete="off"
                    autoCorrect={false}
                    autoFocus
                    onChangeText={setCurrentPassword}
                    placeholder={placeholderCurrent}
                    secureTextEntry
                    style={styles.input}
                    value={currentPassword}
                />
                <Input
                    autoCapitalize="none"
                    autoComplete="off"
                    autoCorrect={false}
                    onChangeText={setNewPassword}
                    placeholder={placeholderNew}
                    secureTextEntry
                    style={styles.input}
                    value={newPassword}
                />
            </View>
        </Card>
    );
}

export function TwoFieldPrompt(props: TwoFieldPromptProps) {
    const { cancelable = false, onCancel = NOOP, visible } = props;
    const [finalVisible, setFinalVisible] = useState(false);

    const handleBackdropPress = useCallback(() => {
        if (cancelable) {
            onCancel();
        }
    }, [cancelable, onCancel]);

    useEffect(() => {
        if (!visible) {
            setFinalVisible(false);
            return;
        }
        const timer = setTimeout(() => setFinalVisible(true), 250);
        return () => clearTimeout(timer);
    }, [visible]);

    return (
        <Modal
            backdropStyle={{ backgroundColor: "rgba(0, 0, 0, 0.6)" }}
            onBackdropPress={handleBackdropPress}
            visible={finalVisible}
            animationType="fade"
            id={props.prompt}
        >
            <ModalContent {...props} />
        </Modal>
    );
}
