import { type RefObject, useEffect } from 'react';

type AnimMode = 'snap-to-boundary' | 'pass-through-down' | 'snap-to-top' | null;

function normalizeWheelDeltaY(event: WheelEvent): number {
  if (event.deltaMode === 1) {
    return event.deltaY * 32;
  }
  if (event.deltaMode === 2) {
    return event.deltaY * window.innerHeight;
  }
  return event.deltaY;
}

const SPRING_OMEGA = 0.015; // Critically damped ~300ms settle, zero overshoot
const HARD_DOWN_SPEED = 2.1; // px/ms
const HARD_DOWN_BURST = 300; // px
const HARD_UP_SPEED = 2.1; // px/ms
const HARD_UP_BURST = 420; // px
const BURST_GAP_MS = 175;
const DOWN_TRIGGER_MIN_PX = 3;

export function useHeroScrollSnap(
  heroSectionRef: RefObject<HTMLElement | null>,
  enabled: boolean,
): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    let animFrameId: number | null = null;
    let animMode: AnimMode = null;
    let animTargetY = 0;
    let animCurrentY = window.scrollY;
    let animVelocity = 0; // px/ms
    let animLastTs = 0;
    let isProgrammaticScroll = false;

    let lastWheelAt = 0;
    let lastWheelDir: 'down' | 'up' | null = null;
    let burstDelta = 0;
    let emaSpeed = 0; // px/ms
    let downMicroAccum = 0;
    let upBurstOriginY = 0;
    let prevUpAbsDelta = 0;

    let boundaryParkedUntil = 0;
    let boundaryParkMaxUntil = 0;
    let boundaryTailUntil = 0;

    let lastScrollY = window.scrollY;
    let lastScrollDir: 'down' | 'up' | null = null;
    let isTouching = false;
    let touchStartedBelowBoundary = false;
    let touchStartY = 0;
    let touchLastY = 0;
    let touchLastTs = 0;
    let touchReleaseSpeed = 0; // px/ms (+ down scroll, - up scroll)
    let settleTimer: number | null = null;

    const prefersReducedMotion = (): boolean =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const getMaxScrollY = (): number =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const getBoundary = (): number => {
      const heroEl = heroSectionRef.current;
      if (heroEl === null) {
        return 0;
      }
      const heroHeight = Math.round(heroEl.getBoundingClientRect().height);
      return Math.min(heroHeight, getMaxScrollY());
    };

    const applyInstantScroll = (y: number): void => {
      const clamped = Math.min(getMaxScrollY(), Math.max(0, y));
      isProgrammaticScroll = true;
      // Must use behavior: 'instant' to bypass html { scroll-behavior: smooth }
      window.scrollTo({ top: clamped, left: 0, behavior: 'instant' });
      lastScrollY = window.scrollY;
      isProgrammaticScroll = false;
    };

    const clearSettleTimer = (): void => {
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }
    };

    const stopAnim = (): void => {
      if (animFrameId !== null) {
        window.cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }
      animMode = null;
      animVelocity = 0;
    };

    const advanceSpringBy = (dt: number): boolean => {
      const maxScroll = getMaxScrollY();
      const clampedTarget = Math.min(maxScroll, Math.max(0, animTargetY));
      const x = animCurrentY - clampedTarget;
      const exp = Math.exp(-SPRING_OMEGA * dt);
      const nextX = (x + (animVelocity + SPRING_OMEGA * x) * dt) * exp;
      animVelocity = (animVelocity - (animVelocity + SPRING_OMEGA * x) * SPRING_OMEGA * dt) * exp;
      animCurrentY = Math.min(maxScroll, Math.max(0, clampedTarget + nextX));

      applyInstantScroll(animCurrentY);

      if (animMode === 'pass-through-down') {
        const boundary = getBoundary();
        if (animCurrentY >= boundary && Math.abs(animCurrentY - clampedTarget) <= 1.5) {
          applyInstantScroll(Math.round(clampedTarget));
          stopAnim();
          return true;
        }
      }

      if (Math.abs(animCurrentY - clampedTarget) <= 0.8 && Math.abs(animVelocity) <= 0.06) {
        const finishedMode = animMode;
        applyInstantScroll(Math.round(clampedTarget));
        stopAnim();
        if (finishedMode === 'snap-to-boundary') {
          boundaryTailUntil = Date.now() + 220;
        }
        return true;
      }

      return false;
    };

    const stepAnim = (ts: number): void => {
      animFrameId = null;
      if (animMode === null) {
        return;
      }

      const dt = Math.min(34, Math.max(4, animLastTs === 0 ? 16 : ts - animLastTs));
      animLastTs = ts;

      const finished = advanceSpringBy(dt);
      if (!finished) {
        animFrameId = window.requestAnimationFrame(stepAnim);
      }
    };

    const startSpring = (
      mode: Exclude<AnimMode, null>,
      targetY: number,
      initialVelocity: number,
    ): void => {
      clearSettleTimer();
      const clampedTarget = Math.min(getMaxScrollY(), Math.max(0, targetY));

      if (prefersReducedMotion()) {
        stopAnim();
        applyInstantScroll(Math.round(clampedTarget));
        return;
      }

      const wasIdle = animMode === null;
      if (wasIdle) {
        animCurrentY = window.scrollY;
        animVelocity = initialVelocity;
        animLastTs = performance.now();
      } else {
        const sameSign =
          (initialVelocity > 0 && animVelocity > 0) || (initialVelocity < 0 && animVelocity < 0);
        animVelocity = sameSign
          ? initialVelocity > 0
            ? Math.max(animVelocity, initialVelocity)
            : Math.min(animVelocity, initialVelocity)
          : initialVelocity;
      }

      animMode = mode;
      animTargetY = clampedTarget;

      // Immediately move on the very first input event so scrolling feels 100% locked to fingers
      if (wasIdle) {
        const finished = advanceSpringBy(12);
        if (finished) {
          return;
        }
      }

      animFrameId ??= window.requestAnimationFrame(stepAnim);
    };

    const scheduleSettle = (): void => {
      clearSettleTimer();
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        if (isTouching || animMode !== null || document.body.style.overflow === 'hidden') {
          return;
        }
        const boundary = getBoundary();
        const currentY = window.scrollY;
        if (boundary < 80 || currentY <= 8 || currentY >= boundary - 8) {
          return;
        }

        if (lastScrollDir === 'down') {
          startSpring('snap-to-boundary', boundary, 1.5);
        } else if (lastScrollDir === 'up') {
          const overshootBuffer = Math.min(220, Math.round(boundary * 0.3));
          const isSlightOvershoot = currentY > boundary - overshootBuffer;
          const isHardUpTouch = touchReleaseSpeed <= -1.4;
          if (touchStartedBelowBoundary && isSlightOvershoot && !isHardUpTouch) {
            touchStartedBelowBoundary = false;
            const now = Date.now();
            boundaryParkedUntil = now + 180;
            boundaryParkMaxUntil = now + 260;
            startSpring('snap-to-boundary', boundary, 1.0);
          } else {
            touchStartedBelowBoundary = false;
            startSpring('snap-to-top', 0, -Math.max(1.8, Math.abs(touchReleaseSpeed)));
          }
        }
      }, 120);
    };

    const handleWheel = (event: WheelEvent): void => {
      if (event.ctrlKey || event.metaKey || document.body.style.overflow === 'hidden') {
        return;
      }
      if (event.target instanceof Element && event.target.closest('[role="dialog"]') !== null) {
        return;
      }

      const deltaPx = normalizeWheelDeltaY(event);
      if (Math.abs(deltaPx) < 0.5) {
        return;
      }

      const boundary = getBoundary();
      if (boundary < 80) {
        return;
      }

      const y = animMode !== null ? animCurrentY : window.scrollY;
      const now = Date.now();
      const dir: 'down' | 'up' = deltaPx > 0 ? 'down' : 'up';
      const gap = now - lastWheelAt;
      const isFreshBurst = gap > BURST_GAP_MS || dir !== lastWheelDir;
      lastWheelAt = now;
      lastWheelDir = dir;

      const absDelta = Math.abs(deltaPx);
      const lastUpDelta = prevUpAbsDelta;
      if (isFreshBurst) {
        burstDelta = absDelta;
        emaSpeed = Math.min(3.2, absDelta / 52);
        downMicroAccum = 0;
        if (dir === 'up') {
          upBurstOriginY = y;
          prevUpAbsDelta = absDelta;
        }
      } else {
        burstDelta += absDelta;
        const instSpeed = absDelta / Math.max(8, gap);
        emaSpeed = emaSpeed * 0.42 + instSpeed * 0.58;
        if (dir === 'up') {
          prevUpAbsDelta = absDelta;
        }
      }

      // ===================== DOWNWARD SCROLL =====================
      if (dir === 'down') {
        boundaryParkedUntil = 0;
        boundaryParkMaxUntil = 0;

        if (y >= boundary - 2) {
          if (
            animMode === null &&
            now < boundaryTailUntil &&
            !isFreshBurst &&
            absDelta < 45 &&
            emaSpeed < 0.55 &&
            burstDelta < HARD_DOWN_BURST
          ) {
            event.preventDefault();
            return;
          }
          if (animMode !== null) {
            stopAnim();
          }
          return;
        }

        downMicroAccum += absDelta;
        if (animMode === null && downMicroAccum < DOWN_TRIGGER_MIN_PX && absDelta < 2) {
          event.preventDefault();
          return;
        }

        event.preventDefault();

        const isHardDown =
          emaSpeed >= HARD_DOWN_SPEED ||
          burstDelta >= Math.min(HARD_DOWN_BURST, Math.round(boundary * 0.42)) ||
          absDelta >= 180;

        if (isHardDown || animMode === 'pass-through-down') {
          const currentTarget = animMode === 'pass-through-down' ? animTargetY : boundary;
          const nextTarget = Math.max(boundary, currentTarget + deltaPx);
          const targetVelocity = Math.max(2.8, emaSpeed * 1.15, absDelta / Math.max(10, gap));
          startSpring('pass-through-down', nextTarget, Math.min(14, targetVelocity));
        } else {
          const gentleVelocity = Math.max(1.8, Math.min(3.2, emaSpeed));
          startSpring('snap-to-boundary', boundary, gentleVelocity);
        }
        return;
      }

      // ===================== UPWARD SCROLL =====================
      boundaryTailUntil = 0;

      const isHardUp = emaSpeed >= HARD_UP_SPEED || burstDelta >= HARD_UP_BURST || absDelta >= 180;
      const upLaunchVelocity = -Math.min(
        14,
        Math.max(2.0, emaSpeed * 1.2, absDelta / Math.max(10, gap)),
      );

      // Case 1: Below Articles (`y > boundary + 14`)
      if (y > boundary + 14) {
        if (animMode !== null) {
          stopAnim();
        }
        // Check if this upward tick reaches or crosses into the Hero zone
        if (y + deltaPx <= boundary + 14) {
          const cameFromDeepBelow = upBurstOriginY > boundary + 64;
          event.preventDefault();
          if (cameFromDeepBelow && !isHardUp) {
            // Gentle scroll back up from deep in Articles -> first park cleanly at Article #1
            boundaryParkedUntil = now + 180;
            boundaryParkMaxUntil = now + 260;
            startSpring('snap-to-boundary', boundary, -Math.max(1.2, emaSpeed));
          } else {
            // Either hard upward scroll OR already near Article #1 -> launch straight to Hero top!
            boundaryParkedUntil = 0;
            boundaryParkMaxUntil = 0;
            startSpring('snap-to-top', 0, upLaunchVelocity);
          }
        }
        return;
      }

      // Case 2: Parked right at Articles top (`Math.abs(y - boundary) <= 14`)
      if (Math.abs(y - boundary) <= 14) {
        // Only absorb dying gentle trackpad inertia from a deep-below arrival;
        // discrete mouse-wheel notches (>=45px), re-accelerations, or sustained rolls launch immediately!
        const isDyingTrackpadInertia =
          !isFreshBurst &&
          !isHardUp &&
          now < boundaryParkedUntil &&
          now < boundaryParkMaxUntil &&
          absDelta < 45 &&
          absDelta <= lastUpDelta + 6;
        if (isDyingTrackpadInertia) {
          boundaryParkedUntil = Math.min(boundaryParkMaxUntil, now + 120);
          event.preventDefault();
          return;
        }
        // Any deliberate or strong upward scroll from Articles -> immediately glide straight to Hero top!
        event.preventDefault();
        boundaryParkedUntil = 0;
        boundaryParkMaxUntil = 0;
        startSpring('snap-to-top', 0, upLaunchVelocity);
        return;
      }

      // Case 3: Inside Hero (`y > 0 && y < boundary - 14`) while scrolling up -> immediately glide to top!
      if (y > 0) {
        event.preventDefault();
        boundaryParkedUntil = 0;
        boundaryParkMaxUntil = 0;
        startSpring('snap-to-top', 0, upLaunchVelocity);
      }
    };

    const handleTouchStart = (event: TouchEvent): void => {
      isTouching = true;
      stopAnim();
      clearSettleTimer();
      const boundary = getBoundary();
      touchStartedBelowBoundary = window.scrollY > boundary + 48;
      const clientY = event.touches[0]?.clientY ?? 0;
      touchStartY = clientY;
      touchLastY = clientY;
      touchLastTs = Date.now();
      touchReleaseSpeed = 0;
    };

    const handleTouchMove = (event: TouchEvent): void => {
      const clientY = event.touches[0]?.clientY;
      if (clientY === undefined) {
        return;
      }
      const now = Date.now();
      const dt = Math.max(8, now - touchLastTs);
      const scrollDelta = touchLastY - clientY;
      touchReleaseSpeed = touchReleaseSpeed * 0.4 + (scrollDelta / dt) * 0.6;
      touchLastY = clientY;
      touchLastTs = now;
    };

    const handleTouchEnd = (): void => {
      isTouching = false;
      const boundary = getBoundary();
      const y = window.scrollY;
      if (boundary < 80) {
        return;
      }

      const totalSwipeDown = touchStartY - touchLastY;
      if (y > 8 && y < boundary - 8) {
        if (totalSwipeDown > 14 && touchReleaseSpeed >= 0 && touchReleaseSpeed < 1.3) {
          startSpring('snap-to-boundary', boundary, Math.max(1.8, touchReleaseSpeed));
          return;
        }
        if (totalSwipeDown < -14 && touchReleaseSpeed <= 0) {
          if (!touchStartedBelowBoundary || touchReleaseSpeed <= -1.2) {
            startSpring('snap-to-top', 0, -Math.max(2.0, Math.abs(touchReleaseSpeed)));
            return;
          }
        }
      }

      scheduleSettle();
    };

    const handleScroll = (): void => {
      if (isProgrammaticScroll || document.body.style.overflow === 'hidden') {
        return;
      }
      const y = window.scrollY;
      const delta = y - lastScrollY;
      lastScrollY = y;

      if (delta > 0) {
        lastScrollDir = 'down';
      } else if (delta < 0) {
        lastScrollDir = 'up';
      }

      if (animMode !== null) {
        if (Math.abs(y - animCurrentY) > 60) {
          stopAnim();
        }
        return;
      }

      if (isTouching) {
        return;
      }

      const boundary = getBoundary();
      if (delta < 0 && y > boundary + 24) {
        touchStartedBelowBoundary = true;
      }

      if (boundary >= 80 && y > 8 && y < boundary - 8) {
        scheduleSettle();
      } else {
        clearSettleTimer();
      }
    };

    const handleHashChange = (): void => {
      stopAnim();
      clearSettleTimer();
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('hashchange', handleHashChange, { passive: true });

    return () => {
      stopAnim();
      clearSettleTimer();
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [heroSectionRef, enabled]);
}
