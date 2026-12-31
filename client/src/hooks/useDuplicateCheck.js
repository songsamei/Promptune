// 닉넴중복확인용 훅
import { useEffect, useState } from 'react';
import { serverUrl } from '../utils';


export default function useDuplicateCheck(type, value, enabled) {
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      return;
    }
    setStatus('checking');
    let ignore = false; // 더 새로 친 값이 있으면 옛날 답은 버림

    const timer = setTimeout(() => {
      fetch(`${serverUrl}/auth/check?type=${type}&value=${encodeURIComponent(value.trim())}`)
        .then(res => res.json())
        .then(data => {
          if (ignore) return;
          if (data.success) setStatus(data.available ? 'available' : 'taken');
          else setStatus('idle');
        })
        .catch(() => { if (!ignore) setStatus('idle'); });
    }, 400); // 0.4초 기다림

    // 0.4초 안에 또 치면 앞의 예약을 취소함
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [type, value, enabled]);

  return status;
}