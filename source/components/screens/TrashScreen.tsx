import React, { useCallback, useContext, useState } from "react";
import { SafeAreaView, StyleSheet } from "react-native";
import {
    Divider,
    Icon,
    Layout,
    List,
    ListItem,
    TopNavigation,
    TopNavigationAction,
    Button,
    OverflowMenu,
    MenuItem
} from "@ui-kitten/components";
import { useSingleState } from "react-obstate";
import { EntryType } from "buttercup";
import { VAULT } from "../../state/vault";
import { VaultContext } from "../../contexts/vault";
import { useTabFocusState } from "../../hooks/vaultTab";
import { useTrashItems, useTrashCount } from "../../hooks/trash";
import { setBusyState } from "../../services/busyState";
import { notifyError, notifySuccess } from "../../library/notifications";
import { ConfirmPrompt } from "../prompts/ConfirmPrompt";
import { EmptyState } from "../EmptyState";
import { SiteIcon } from "../media/SiteIcon";
import { getEntryDomain } from "../../library/entry";
import { restoreTrashItem, permanentlyDeleteTrashItem, emptyTrash } from "../../services/trash";

interface TrashItem {
    id: string;
    title: string;
    type: "entry" | "group";
    entryType?: EntryType;
    entryProperties?: Record<string, string>;
}

const styles = StyleSheet.create({
    footer: {
        flexDirection: "row",
        justifyContent: "flex-end",
        padding: 8,
        gap: 8
    },
    listContainer: {},
    contentContainer: { paddingHorizontal: 8, paddingVertical: 4 },
    menuItemContent: {}
});

const BackIcon = props => <Icon {...props} name="arrow-back" />;

/** Per-item overflow menu showing Restore / Delete Permanently */
function ItemMenu({ item, onRestore, onDelete }) {
    const [visible, setVisible] = useState(false);
    const items = [
        {
            text: "Restore",
            onPress: () => {
                onRestore(item.id, item.type);
                setVisible(false);
            }
        },
        {
            text: "Delete Permanently",
            onPress: () => {
                onDelete(item.id, item.type);
                setVisible(false);
            }
        }
    ];
    const renderToggleButton = () => (
        <Button
            appearance="ghost"
            size="tiny"
            accessoryLeft={p => <Icon {...p} name="more-vertical-outline" />}
            onPress={() => setVisible(true)}
            status="basic"
        />
    );
    return (
        <Layout style={styles.menuItemContent} level="1">
            <OverflowMenu
                anchor={renderToggleButton}
                visible={visible}
                onSelect={() => {}}
                onBackdropPress={() => setVisible(false)}
            >
                {items.map((it, idx) => (
                    <MenuItem key={idx} title={it.text} onPress={it.onPress} disabled={false} />
                ))}
            </OverflowMenu>
        </Layout>
    );
}

export function TrashScreen({ navigation }) {
    const [currentSource] = useSingleState(VAULT, "currentSource");
    const { readOnly } = useContext(VaultContext);
    const trashItems = useTrashItems(currentSource);
    const trashCount = useTrashCount(currentSource);
    const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);
    const [restoreTarget, setRestoreTarget] = useState<{
        id: string;
        type: "entry" | "group";
    } | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{
        id: string;
        type: "entry" | "group";
        title: string;
    } | null>(null);

    useTabFocusState("trash", `Trash (${trashCount.entries + trashCount.groups})`);

    const handleRestore = useCallback(
        async (id: string) => {
            setBusyState("Restoring item");
            try {
                await restoreTrashItem(currentSource, id);
                notifySuccess("Restored", "Item was restored successfully");
            } catch (err) {
                console.error(err);
                notifyError("Failed restoring", err.message);
            } finally {
                setBusyState(null);
            }
        },
        [currentSource]
    );

    const handlePermanentDelete = useCallback(
        async (id: string, type: "entry" | "group") => {
            setBusyState("Deleting item permanently");
            try {
                await permanentlyDeleteTrashItem(currentSource, id, type);
            } catch (err) {
                console.error(err);
                notifyError("Failed deleting", err.message);
            } finally {
                setBusyState(null);
            }
        },
        [currentSource]
    );

    const handleEmptyTrash = useCallback(async () => {
        setBusyState("Emptying trash");
        try {
            await emptyTrash(currentSource);
            navigation.goBack();
        } catch (err) {
            console.error(err);
            notifyError("Failed emptying trash", err.message);
        } finally {
            setBusyState(null);
        }
        setShowEmptyConfirm(false);
    }, [currentSource, navigation]);

    const navigateBack = () => navigation.goBack();
    const BackAction = () => <TopNavigationAction icon={BackIcon} onPress={navigateBack} />;

    /** Render a single trash item row */
    const renderItem = ({ item }) => (
        <ListItem
            key={item.id}
            title={item.title}
            description={
                item.type === "entry" && item.entryType === EntryType.Login
                    ? item.entryProperties?.username
                    : item.type === "group"
                      ? "Trash group"
                      : undefined
            }
            accessoryLeft={
                item.type === "group" ? (
                    <Icon name="folder-outline" />
                ) : (
                    <SiteIcon
                        domain={getEntryDomain(item.entryProperties || {})}
                        size={28}
                        type={item.entryType || EntryType.Login}
                    />
                )
            }
            accessoryRight={() =>
                !readOnly ? (
                    <ItemMenu
                        item={item as unknown as TrashItem}
                        onRestore={(id, type) => setRestoreTarget({ id, type })}
                        onDelete={(id, type) => setDeleteTarget({ id, type, title: item.title })}
                    />
                ) : undefined
            }
            onPress={() => {
                navigation.push("EntryDetails", { entryID: item.id, groupID: null });
            }}
        />
    );

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <TopNavigation
                title={`Trash (${trashCount.entries + trashCount.groups})`}
                alignment="center"
                accessoryLeft={BackAction}
            />
            {readOnly && (
                <Layout style={{ padding: 4 }}>
                    <Divider />
                </Layout>
            )}
            <Layout style={{ flex: 1 }}>
                {trashItems.length === 0 ? (
                    <EmptyState
                        title="Trash Empty"
                        description="No items in the trash."
                        icon="trash-2-outline"
                    />
                ) : (
                    <List
                        style={styles.listContainer}
                        contentContainerStyle={styles.contentContainer}
                        data={trashItems}
                        renderItem={renderItem}
                    />
                )}
            </Layout>

            {/* Footer with empty-trash button */}
            <Layout style={styles.footer}>
                {!readOnly && (
                    <Button
                        appearance="ghost"
                        status="danger"
                        onPress={() => setShowEmptyConfirm(true)}
                        disabled={trashCount.entries === 0 && trashCount.groups === 0}
                    >
                        Empty Trash
                    </Button>
                )}
            </Layout>

            <ConfirmPrompt
                cancelable
                confirmText="Empty Trash"
                onCancel={() => setShowEmptyConfirm(false)}
                onConfirm={handleEmptyTrash}
                prompt={`Permanently delete all ${trashCount.entries + trashCount.groups} items in trash?`}
                title="Empty Trash"
                visible={showEmptyConfirm}
            />

            <ConfirmPrompt
                cancelable
                confirmText="Restore"
                onCancel={() => setRestoreTarget(null)}
                onConfirm={() => restoreTarget && handleRestore(restoreTarget.id)}
                prompt="Restore this item to the vault?"
                title="Restore Item"
                visible={!!restoreTarget}
            />

            <ConfirmPrompt
                cancelable
                confirmText="Delete"
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() =>
                    deleteTarget && handlePermanentDelete(deleteTarget.id, deleteTarget.type)
                }
                prompt={`Permanently delete '${deleteTarget?.title}'? This cannot be undone.`}
                title="Delete Permanently"
                visible={!!deleteTarget}
            />
        </SafeAreaView>
    );
}
