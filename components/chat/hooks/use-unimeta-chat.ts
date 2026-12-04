"use client";

import { useState, useEffect, useRef, useReducer, useCallback } from "react";
import { aiChatService, ChatMessage } from "@/src/services/ai-chat-service";
import { apiClient } from "@/src/services/api-client";
import { liveChatService, ChatSession } from "@/src/services/live-chat-service";
import { useAuth } from "@/src/contexts/auth-context";
import { ApiError } from "@/src/services/api-result";
import {
  MascotState,
  mascotReducer,
  MASCOT_PRELOAD_IMAGES,
} from "../types";

export function useUniMetaChat(initiallyOpen = false) {
  const {user}=useAuth();
  const [isOpen, setIsOpen] = useState(initiallyOpen);
  const [mascotState, dispatchMascot] = useReducer(mascotReducer, "idle");
  const [displayedState, setDisplayedState] = useState<MascotState>("greeting");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [mascotMounted, setMascotMounted] = useState(false);
  const [mascotVisible, setMascotVisible] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    ...(apiClient.isUsingMock()?[aiChatService.getInitialWelcome()]:[]),
  ]);
  const [sessions,setSessions]=useState<ChatSession[]>([]);
  const [sessionId,setSessionId]=useState<number|null>(null);
  const [historyBusy,setHistoryBusy]=useState(false);
  const requestInFlightRef = useRef(false);
  const sendAbortRef = useRef<AbortController | null>(null);
  const changeHistory = async (action: () => Promise<void>) => {
    if (requestInFlightRef.current) return;
    requestInFlightRef.current = true;
    setHistoryBusy(true);
    setError("");
    setRetryQuery("");
    try {
      await action();
    } catch (error) {
      setError(error instanceof Error ? error.message : "تعذر تحديث المحادثة.");
    } finally {
      requestInFlightRef.current = false;
      setHistoryBusy(false);
    }
  };
  const selectSession = (id: number | null) => changeHistory(async () => {
    const saved = id === null ? [] : await liveChatService.messages(id);
    setSessionId(id);
    setMessages(saved);
  });
  const deleteSession = async () => {
    if (sessionId === null) return;
    await changeHistory(async () => {
      await liveChatService.remove(sessionId);
      setSessions((rows) => rows.filter((row) => row.id !== sessionId));
      setSessionId(null);
      setMessages([]);
    });
  };
  const [inputVal, setInputVal] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState("");
  const [retryQuery, setRetryQuery] = useState("");
  const [retryAfterSeconds, setRetryAfterSeconds] = useState(0);
  const isRetryCountdownActive = retryAfterSeconds > 0;
  useEffect(() => {
    if (!isRetryCountdownActive) return;
    const timer = setInterval(() => setRetryAfterSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [isRetryCountdownActive]);
  useEffect(() => {
    if (!isOpen) sendAbortRef.current?.abort();
    return () => sendAbortRef.current?.abort();
  }, [isOpen]);
  useEffect(() => {
    if (!isOpen || !user?.id || apiClient.isUsingMock()) return;
    let active = true;
    void liveChatService.sessions().then((rows) => {
      if (active && !requestInFlightRef.current) setSessions(rows);
    }).catch((error: Error) => {
      if (active && !requestInFlightRef.current) setError(error.message);
    });
    return () => { active = false; };
  }, [isOpen, user?.id]);

  const windowRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const greetingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const answeredTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      MASCOT_PRELOAD_IMAGES.forEach((src) => {
        const img = new window.Image();
        img.src = src;
      });
    }
  }, []);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(
        window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches
      );
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const clearAllTimers = useCallback(() => {
    if (greetingTimerRef.current) clearTimeout(greetingTimerRef.current);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (answeredTimerRef.current) clearTimeout(answeredTimerRef.current);
  }, []);

  useEffect(() => {
    let unmountTimer: NodeJS.Timeout;
    if (isOpen) {
      clearAllTimers();
      dispatchMascot({ type: "OPEN_CHAT" });


      const raf = requestAnimationFrame(() => {
        setDisplayedState("greeting");
        setMascotMounted(true);
        setMascotVisible(true);
      });

      greetingTimerRef.current = setTimeout(() => {
        dispatchMascot({ type: "GREETING_TIMEOUT" });
      }, 2500);

      return () => {
        cancelAnimationFrame(raf);
      };
    } else {
      clearAllTimers();
      dispatchMascot({ type: "CLOSE_CHAT" });
      unmountTimer = setTimeout(() => {
        setMascotVisible(false);
        setMascotMounted(false);
      }, 250);
    }

    return () => {
      clearTimeout(unmountTimer);
      clearAllTimers();
    };
  }, [isOpen, clearAllTimers]);

  useEffect(() => {
    if (mascotState === displayedState) return;

    const transition = requestAnimationFrame(()=>setIsTransitioning(true));
    const timer = setTimeout(() => {
      setDisplayedState(mascotState);
      setIsTransitioning(false);
    }, 110);

    return () => {cancelAnimationFrame(transition);clearTimeout(timer);};
  }, [mascotState, displayedState]);

  useEffect(() => {
    if (mascotState === "answered") {
      if (answeredTimerRef.current) clearTimeout(answeredTimerRef.current);
      answeredTimerRef.current = setTimeout(() => {
        dispatchMascot({ type: "ANSWER_TIMEOUT" });
      }, 3000);
    }
  }, [mascotState]);

  useEffect(() => {
    if (!isOpen) return;
    const scrollContainer = messagesEndRef.current?.parentElement;
    if (!scrollContainer) return;
    const distanceToBottom = scrollContainer.scrollHeight - scrollContainer.scrollTop - scrollContainer.clientHeight;
    if (distanceToBottom < 120) messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputVal(e.target.value);
    if (!isTyping) {
      dispatchMascot({ type: "USER_START_TYPING" });
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        dispatchMascot({ type: "USER_STOP_TYPING" });
      }, 2000);
    }
  };

  const handleSend = async (e?: React.FormEvent, suggestedQuestion?: string) => {
    if (e) e.preventDefault();
    const query = (suggestedQuestion ?? inputVal).trim();
    if (!query || isTyping || historyBusy || requestInFlightRef.current || retryAfterSeconds > 0) return;
    if (!apiClient.isUsingMock() && Array.from(query).length > 4000) {
      setError("الحد الأقصى لطول الرسالة 4000 حرف.");
      return;
    }
    requestInFlightRef.current = true;
    const controller = new AbortController();
    sendAbortRef.current = controller;
    setError("");
    setRetryQuery("");
    setRetryAfterSeconds(0);
    if(!apiClient.isUsingMock()&&!user){
      setIsTyping(true);setError("");clearAllTimers();dispatchMascot({type:"SEND_MESSAGE"});
      void liveChatService.publicSend(query,messages,controller.signal).then(saved=>{setMessages(prev=>[...prev,...saved]);setInputVal("");setRetryQuery("");dispatchMascot({type:"RECEIVE_ANSWER"});}).catch((e:unknown)=>{if(controller.signal.aborted)return;setRetryQuery(query);if(e instanceof ApiError && e.status===429){const delay=e.retryAfterSeconds??10;setRetryAfterSeconds(delay);setError(`الخدمة مزدحمة حالياً. جرّب بعد ${delay} ثانية.`);}else if(e instanceof ApiError && (e.status===502||e.status===503||e.status===504)){setError("خدمة المساعد غير متاحة مؤقتاً. يمكنك إعادة المحاولة يدوياً.");}else setError(e instanceof Error?e.message:"تعذر إرسال الرسالة. حاول مجدداً.");}).finally(()=>{setIsTyping(false);requestInFlightRef.current=false;if(sendAbortRef.current===controller)sendAbortRef.current=null;});
      return;
    }
    if(!apiClient.isUsingMock()){
      setIsTyping(true);setError("");clearAllTimers();dispatchMascot({type:"SEND_MESSAGE"});
      void (async()=>{let id=sessionId;if(id===null){const created=await liveChatService.create(query,controller.signal);id=created.id;setSessionId(id);setSessions(s=>[created,...s]);}const saved=await liveChatService.send(id,query,controller.signal);setMessages(prev=>[...prev,...saved]);setInputVal("");setRetryQuery("");dispatchMascot({type:"RECEIVE_ANSWER"});})().catch((e:unknown)=>{if(controller.signal.aborted)return;setRetryQuery(query);if(e instanceof ApiError&&e.status===429){const delay=e.retryAfterSeconds??10;setRetryAfterSeconds(delay);setError(`الخدمة مزدحمة حالياً. جرّب بعد ${delay} ثانية.`);}else if(e instanceof ApiError&&[502,503,504].includes(e.status??0))setError("خدمة المساعد غير متاحة مؤقتاً. يمكنك إعادة المحاولة يدوياً.");else setError(e instanceof Error?e.message:"تعذر إرسال الرسالة. حاول مجدداً.");}).finally(()=>{setIsTyping(false);requestInFlightRef.current=false;if(sendAbortRef.current===controller)sendAbortRef.current=null;});
      return;
    }

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: "user",
      text: query,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal("");

    clearAllTimers();
    dispatchMascot({ type: "SEND_MESSAGE" });
    setIsTyping(true);

    try {
      const assistantMsg = await aiChatService.sendMessage(query, messages);
      setMessages((prev) => [...prev, assistantMsg]);
      dispatchMascot({ type: "RECEIVE_ANSWER" });
    } catch (requestError) {
      if(controller.signal.aborted)return;
      setRetryQuery(query);
      if(requestError instanceof ApiError && requestError.status===429){const delay=requestError.retryAfterSeconds??10;setRetryAfterSeconds(delay);setError(`الخدمة مزدحمة حالياً. جرّب بعد ${delay} ثانية.`);}else setError(
        requestError instanceof Error
          ? requestError.message
          : "تعذر الحصول على رد من المساعد. حاول مجددًا لاحقًا."
      );
    } finally {
      setIsTyping(false);
      requestInFlightRef.current = false;
      if(sendAbortRef.current===controller)sendAbortRef.current=null;
    }
  };

  return {
    sessions,sessionId,selectSession,deleteSession,historyBusy,
    isOpen,
    setIsOpen,
    isMobile,
    mascotMounted,
    mascotVisible,
    displayedState,
    isTransitioning,
    messages,
    inputVal,
    isTyping,
    error,
    retryQuery,
    retryAfterSeconds,
    windowRef,
    buttonRef,
    messagesEndRef,
    handleInputChange,
    handleSend,
  };
}

