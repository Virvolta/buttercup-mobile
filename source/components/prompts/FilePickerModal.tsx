import React, { useCallback, useEffect, useState } from "react";
import { Dimensions, ScrollView } from "react-native";
import { Card, Icon, ListItem, Modal, Text } from "@ui-kitten/components";
import prettyBytes from "pretty-bytes";
import { getCurrentInterface, prepareLocalFileInterface } from "../../services/fileBrowser";
import { notifyError } from "../../library/notifications";

interface PickerItem {
    name: string;
    identifier: string;
    isDir: boolean;
    size: number;
}

interface FilePickerModalProps {
    visible: boolean;
    title?: string;
    /** Filtre d'extension optionnel (ex: "csv") : les autres fichiers sont estompés/désactivés */
    extension?: string;
    onSelect: (path: string) => void;
    onCancel: () => void;
}

const BACKDROP_STYLE = { backgroundColor: "rgba(0, 0, 0, 0.6)" };
const CARD_STYLE = { maxHeight: Math.round(Dimensions.get("window").height * 0.7) };
const SCROLL_STYLE = { minHeight: 120 };

function parentOf(identifier: string, root: string): string {
    const trimmed = identifier.replace(/\/+$/, "");
    if (trimmed === root) return root;
    return trimmed.substring(0, trimmed.lastIndexOf("/")) || root;
}

function sorter(a: PickerItem, b: PickerItem): number {
    if (a.isDir && !b.isDir) return -1;
    if (!a.isDir && b.isDir) return 1;
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

export function FilePickerModal(props: FilePickerModalProps) {
    const { visible, title = "Select a file", extension = null, onSelect, onCancel } = props;
    const [items, setItems] = useState<Array<PickerItem>>([]);
    const [loading, setLoading] = useState(false);

    const loadDirectory = useCallback(async (dirPath: string) => {
        const fsInterface = getCurrentInterface();
        if (!fsInterface) {
            notifyError("File browser unavailable", "Local file interface not ready");
            return;
        }
        setLoading(true);
        try {
            const results = await fsInterface.getDirectoryContents({
                identifier: dirPath,
                name: null
            });
            const newItems = results
                .map(result => ({
                    name: result.name,
                    identifier: String(result.identifier),
                    isDir: result.type === "directory",
                    size: Number(result.size ?? 0)
                }))
                .sort(sorter);
            const root = getCurrentInterface().getRootPathIdentifier().identifier as string;
            if (dirPath !== root) {
                newItems.unshift({
                    name: "..",
                    identifier: parentOf(dirPath, root),
                    isDir: true,
                    size: 0
                });
            }
            setItems(newItems);
        } catch (err) {
            console.error(err);
            notifyError("Error fetching contents", err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!visible) return;
        let cancelled = false;
        (async () => {
            if (!getCurrentInterface()) {
                await prepareLocalFileInterface();
            }
            if (cancelled) return;
            const root = getCurrentInterface().getRootPathIdentifier().identifier as string;
            await loadDirectory(root);
        })().catch(err => {
            console.error(err);
            notifyError("File browser failure", err.message);
        });
        return () => {
            cancelled = true;
        };
    }, [visible, loadDirectory]);

    const handlePress = useCallback(
        (item: PickerItem) => {
            if (item.isDir) {
                loadDirectory(item.identifier);
            } else {
                onSelect(item.identifier);
            }
        },
        [loadDirectory, onSelect]
    );

    return (
        <Modal
            animationType="fade"
            backdropStyle={BACKDROP_STYLE}
            onBackdropPress={onCancel}
            visible={visible}
        >
            <Card
                header={headerProps => (
                    <Text {...headerProps} category="s1">
                        {title}
                    </Text>
                )}
                style={CARD_STYLE}
            >
                <ScrollView style={SCROLL_STYLE}>
                    {items.map(item => {
                        const matchesFilter =
                            !extension ||
                            item.name.toLowerCase().endsWith(`.${extension.toLowerCase()}`);
                        return (
                            <ListItem
                                key={item.identifier}
                                title={item.name}
                                description={item.isDir ? null : prettyBytes(item.size)}
                                onPress={() => handlePress(item)}
                                accessoryLeft={iconProps => (
                                    <Icon
                                        {...iconProps}
                                        name={
                                            item.isDir
                                                ? item.name === ".."
                                                    ? "arrow-back-outline"
                                                    : "folder-outline"
                                                : "file-outline"
                                        }
                                    />
                                )}
                                disabled={!item.isDir && !matchesFilter}
                                style={!item.isDir && !matchesFilter ? { opacity: 0.4 } : null}
                            />
                        );
                    })}
                    {!loading && items.length === 0 && (
                        <Text style={{ padding: 20, textAlign: "center", opacity: 0.6 }}>
                            No files here
                        </Text>
                    )}
                </ScrollView>
            </Card>
        </Modal>
    );
}
