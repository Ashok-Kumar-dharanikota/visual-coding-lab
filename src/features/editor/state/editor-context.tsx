import {
    createContext,
    useContext,
    useReducer,
    type Dispatch,
    type PropsWithChildren,
} from 'react';

import { createInitialEditorState } from '../model/initial-state';
import type { EditorState } from '../model/types';
import { editorReducer, type EditorAction } from './editor-reducer';

interface EditorContextValue {
    state: EditorState;
    dispatch: Dispatch<EditorAction>;
}

const EditorContext = createContext<EditorContextValue | null>(null);

export function EditorProvider({
    children,
}: PropsWithChildren) {
    const [state, dispatch] = useReducer(
        editorReducer,
        undefined,
        createInitialEditorState
    );

    return (
        <EditorContext.Provider value={{ state, dispatch }}>
            {children}
        </EditorContext.Provider>
    );
}

export function useEditorContext() {
    const context = useContext(EditorContext);

    if (!context) {
        throw new Error(
            'useEditorContext must be used inside EditorProvider'
        );
    }

    return context;
}