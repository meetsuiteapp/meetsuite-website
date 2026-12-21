'use client';

import { useRef, useState } from 'react';

const VIDEOS = [
    { title: 'MeetSuite product demo', label: 'Product demo', em: 'Video placeholder' },
    { title: 'Set up in two minutes', label: 'Set up in 2 minutes', em: 'Placeholder' },
    { title: 'Build a pre-call brief', label: 'Build a pre-call brief', em: 'Placeholder' },
    { title: 'Follow-ups in your voice', label: 'Follow-ups in your voice', em: 'Placeholder' },
] as const;

export function VideoButton({
    title,
    label,
    em,
    main,
}: {
    title: string;
    label: string;
    em: string;
    main?: boolean;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [body, setBody] = useState<React.ReactNode>(null);

    const open = () => {
        setBody(
            <div>
                <h3>{title}</h3>
                <p style={{ color: '#b5a68f' }}>
                    Video coming soon. Add a video URL in this button’s data-src attribute.
                </p>
            </div>,
        );
        dialogRef.current?.showModal();
    };

    const close = () => {
        dialogRef.current?.close();
        setBody(null);
    };

    return (
        <>
            <button
                type="button"
                className="vid"
                data-title={title}
                aria-label={`Play ${title.toLowerCase()}`}
                onClick={open}
            >
                <span className="play" />
                <span className="vc">
                    <span>{label}</span>
                    <em>{em}</em>
                </span>
            </button>
            <dialog
                ref={dialogRef}
                id={main ? 'vm' : undefined}
                onClose={() => setBody(null)}
                onClick={(e) => {
                    if (e.target === dialogRef.current) close();
                }}
            >
                <button type="button" className="x" aria-label="Close video" onClick={close}>
                    ✕
                </button>
                <div className="vb" id={main ? 'vb' : undefined}>
                    {body}
                </div>
            </dialog>
        </>
    );
}

export function DemoVideos() {
    return (
        <section id="demo" className="c">
            <div className="w">
                <h2 className="rv">See MeetSuite in action</h2>
                <p className="sub rv">Watch a full call from preparation to follow-up in under three minutes.</p>
                <div className="main rv">
                    <VideoButton {...VIDEOS[0]} main />
                </div>
                <div className="vs">
                    <div className="rv">
                        <VideoButton {...VIDEOS[1]} />
                    </div>
                    <div className="rv">
                        <VideoButton {...VIDEOS[2]} />
                    </div>
                    <div className="rv">
                        <VideoButton {...VIDEOS[3]} />
                    </div>
                </div>
            </div>
        </section>
    );
}