import React from 'react';
import { motion } from 'framer-motion';

interface VideoPlayerProps {
    youtubeUrl: string | null;
    localPath: string | null;
    title: string;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ youtubeUrl, localPath, title }) => {
    const getYoutubeId = (url: string) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const youtubeId = youtubeUrl ? getYoutubeId(youtubeUrl) : null;

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl border border-slate-200 dark:border-slate-800"
        >
            {youtubeId ? (
                <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1`}
                    title={title}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                ></iframe>
            ) : localPath ? (
                <video
                    controls
                    className="w-full h-full object-contain"
                    src={localPath.startsWith('http') ? localPath : `${window.location.protocol}//${window.location.hostname}:8080/uploads/videos/${localPath.split('/').pop()}`}
                >
                    Your browser does not support the video tag.
                </video>
            ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500 italic">
                    No video source available
                </div>
            )}
        </motion.div>
    );
};

export default VideoPlayer;
