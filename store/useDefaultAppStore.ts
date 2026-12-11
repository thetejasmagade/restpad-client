import { UUID } from 'crypto';
import { create } from 'zustand';

type State = {
    userInfo: {
        id: UUID | undefined,
        email: string,
        fullName: string,
    };
    updateUserInfo: (data: any) => void;
};

export const useDefaultAppStore = create<State>((set) => ({
    userInfo: {
        id: undefined,
        email: "",
        fullName: "",
    },
    updateUserInfo: (data: any) => set((state) => state.userInfo = data),
}));
