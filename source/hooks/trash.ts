import { useCallback, useEffect, useState } from "react";
import { VaultSourceID } from "buttercup";
import { getVaultManager } from "../services/buttercup";
import { getTrashItems } from "../services/trash";

export interface TrashItemDisplay {
    id: string;
    title: string;
    type: "entry" | "group";
    entryType?: number;
    entryProperties?: Record<string, string>;
}

/** Hook that returns the list of trash items with live updates */
export function useTrashItems(sourceID: VaultSourceID): Array<TrashItemDisplay> {
    const [items, setItems] = useState<Array<TrashItemDisplay>>([]);

    const updateItems = useCallback(() => {
        if (!sourceID) return;
        const result = getTrashItems(sourceID);
        setItems(result);
    }, [sourceID]);

    useEffect(() => {
        if (!sourceID) return;
        const source = getVaultManager().getSourceForID(sourceID);
        if (!source) return;
        updateItems();
        source.on("updated", updateItems);
        return () => {
            source.off("updated", updateItems);
        };
    }, [sourceID, updateItems]);

    return items;
}

/** Hook that returns trash entry/group counts with live updates */
export function useTrashCount(sourceID: VaultSourceID): { entries: number; groups: number } {
    const [count, setCount] = useState({ entries: 0, groups: 0 });

    useEffect(() => {
        if (!sourceID) return;
        const source = getVaultManager().getSourceForID(sourceID);
        if (!source) return;

        const refresh = () => {
            const tg = source.vault.getTrashGroup();
            if (tg) {
                setCount({
                    entries: tg.getAllEntries().length,
                    groups: tg.getAllGroups().length
                });
            } else {
                setCount({ entries: 0, groups: 0 });
            }
        };

        refresh();
        source.on("updated", refresh);
        return () => {
            source.off("updated", refresh);
        };
    }, [sourceID]);

    return count;
}
