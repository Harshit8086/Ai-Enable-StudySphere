import {
    StreamVideo,
    StreamVideoClient,
    User,
} from "@stream-io/video-react-sdk";
import React, { createContext, useContext, useEffect, useState } from "react";
import api from "@/lib/api/client";

interface StreamVideoContextType {
    client: StreamVideoClient | null;
    isReady: boolean;
}

const StreamVideoContext = createContext<StreamVideoContextType | undefined>(
    undefined
);

export const StreamVideoProvider = ({
    children,
}: {
    children: React.ReactNode;
}) => {
    const [client, setClient] = useState<StreamVideoClient | null>(null);
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        const initClient = async () => {
            try {
                const storedUser = localStorage.getItem("studysphere_user");
                if (!storedUser) return;
                const user = JSON.parse(storedUser);

                const streamUserId = user.email.replace(/[^a-zA-Z0-9@_-]/g, '_');

                const response = await api.get<{ token: string; apiKey: string }>("/meetings/token", {
                    params: { userId: streamUserId }
                });
                const { token, apiKey } = response.data;

                if (!apiKey) {
                    console.error("Stream API key not found");
                    return;
                }

                const streamUser: User = {
                    id: streamUserId,
                    name: user.name,
                    image: `https://getstream.io/random_svg/?id=${user.email}&name=${user.name}`,
                };

                const newClient = new StreamVideoClient({
                    apiKey,
                    user: streamUser,
                    token,
                });

                setClient(newClient);
                setIsReady(true);
            } catch (error) {
                console.error("Failed to initialize Stream Video client:", error);
            }
        };

        initClient();
    }, []);

    return (
        <StreamVideoContext.Provider value={{ client, isReady }}>
            {client ? (
                <StreamVideo client={client}>{children}</StreamVideo>
            ) : (
                children
            )}
        </StreamVideoContext.Provider>
    );
};

export const useStreamVideoContext = () => {
    const context = useContext(StreamVideoContext);
    if (!context) {
        throw new Error(
            "useStreamVideoContext must be used within a StreamVideoProvider"
        );
    }
    return context;
};
