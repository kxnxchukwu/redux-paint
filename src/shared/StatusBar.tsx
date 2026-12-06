import { ReactElement, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { dismissNotice, noticeSelector } from "../modules/notice/slice";
import { replayingSelector } from "../modules/replay/slice";

const NOTICE_MS = 5000;

/** XP-style status bar; also the live region that announces notices. */
export const StatusBar = (): ReactElement => {
  const dispatch = useDispatch();
  const notice = useSelector(noticeSelector);
  const replaying = useSelector(replayingSelector);

  useEffect(() => {
    if (!notice || notice.persist) {
      return;
    }
    const timer = setTimeout(() => dispatch(dismissNotice()), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, dispatch]);

  return (
    <footer className="status-bar">
      <p className="status-bar-field" role="status">
        {notice?.text ?? (replaying ? "Replaying…" : "")}
      </p>
    </footer>
  );
};
