import { CircleCheck, Droplets, Send } from 'lucide-react';

export function TelegramCoach() {
  return (
    <section id="telegram-coach" className="uw-section">
      <div className="uw-card uw-split uw-telegram">
        <div className="uw-split__copy">
          <div className="uw-kicker">Stay in your rhythm</div>
          <h2>A little nudge.<br />A stronger habit.</h2>
          <p>Get your daily workout, hydration reminders, and weekly reports through Telegram. Every update stays in sync with GymWeek.</p>
        </div>
        <div className="uw-rows">
          <div className="uw-row">
            <span className="uw-icon" style={{ '--c': '#65c8ff' }}><Send size={19} /></span>
            <div className="uw-row__text"><b>Your daily plan is ready</b><small>Telegram Coach · 07:00</small></div>
            <span className="uw-tag">Start live</span>
          </div>
          <div className="uw-row">
            <span className="uw-icon" style={{ '--c': '#65c8ff' }}><Droplets size={19} /></span>
            <div className="uw-row__text"><b>Time for some water</b><small>1,250 ml logged today</small></div>
            <span className="uw-tag" style={{ '--c': '#65c8ff' }}>+250 ml</span>
          </div>
          <div className="uw-row">
            <span className="uw-icon"><CircleCheck size={19} /></span>
            <div className="uw-row__text"><b>Workout saved to GymWeek</b><small>Your streak is growing</small></div>
            <CircleCheck size={20} className="uw-muted" />
          </div>
        </div>
      </div>
    </section>
  );
}
