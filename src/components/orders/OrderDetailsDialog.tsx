import { Drawer } from 'vaul';
import {
  Banknote,
  Bike,
  Check,
  CheckCircle2,
  Clock,
  Info,
  Phone,
  ReceiptText,
  ShoppingBag,
  Star,
  ThumbsUp,
  Timer,
  User,
  Utensils,
  X,
  XCircle,
} from 'lucide-react';
import {
  PLACEHOLDER_DELIVERY_PERSON,
  canOrderBeCanceled,
  canOrderBeRated,
  getCancellationReasonLabel,
  getOrderItemsCount,
  type OrderModel,
  type OrderStatus,
} from '../../types/models';
import { formatTimelineDateTime, getShortOrderId } from '../../utils/dates';
import { platform } from '../../services/platform';
import { LottiePlayer } from '../ui/LottiePlayer';

type StepState = 'completed' | 'current' | 'pending' | 'failed';

interface TimelineStep {
  status: OrderStatus;
  title: string;
  description: string;
  lottie: string;
  timestamp?: string;
  state: StepState;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}

const STEP_ORDER: OrderStatus[] = [
  'placed',
  'accepted',
  'preparing',
  'inTransit',
  'delivered',
];

function getStepMeta(status: OrderStatus) {
  switch (status) {
    case 'placed':
      return {
        title: 'تم استلام الطلب',
        desc: 'تم تأكيد طلبك بنجاح',
        icon: ReceiptText,
        lottie: '/lottie/Clock_loop.json',
      };
    case 'accepted':
      return {
        title: 'تم قبول الطلب',
        desc: 'تم قبول طلبك من المتجر',
        icon: ThumbsUp,
        lottie: '/lottie/Offer.json',
      };
    case 'preparing':
      return {
        title: 'جاري التحضير',
        desc: 'المتجر يحضر طلبك الآن',
        icon: Utensils,
        lottie: '/lottie/Clock_loop.json',
      };
    case 'inTransit':
      return {
        title: 'في الطريق إليك',
        desc: 'عامل التوصيل في طريقه إليك',
        icon: Bike,
        lottie: '/lottie/Deliveryguy.json',
      };
    case 'delivered':
      return {
        title: 'تم التوصيل',
        desc: 'تم تسليم طلبك بنجاح',
        icon: CheckCircle2,
        lottie: '/lottie/Success.json',
      };
    case 'canceled':
      return {
        title: 'تم إلغاء الطلب',
        desc: 'تم إلغاء الطلب',
        icon: XCircle,
        lottie: '/lottie/failedred.json',
      };
  }
}

function buildSteps(order: OrderModel): TimelineStep[] {
  const isCanceled = order.status === 'canceled';
  const currentIdx = STEP_ORDER.indexOf(order.status);

  const steps: TimelineStep[] = STEP_ORDER.map((status, i) => {
    let state: StepState;
    if (isCanceled) {
      state = i < currentIdx ? 'completed' : 'failed';
    } else if (i < currentIdx) {
      state = 'completed';
    } else if (i === currentIdx) {
      state = 'current';
    } else {
      state = 'pending';
    }

    const meta = getStepMeta(status);
    return {
      status,
      title: meta.title,
      description: state === 'pending' ? 'في انتظار التنفيذ' : meta.desc,
      lottie: meta.lottie,
      icon: meta.icon,
      state,
      timestamp:
        state === 'pending'
          ? undefined
          : status === 'placed'
            ? order.createdAt
            : status === order.status
              ? order.updatedAt
              : undefined,
    };
  });

  if (isCanceled) {
    steps.push({
      status: 'canceled',
      title: 'تم إلغاء الطلب',
      description: getCancellationReasonLabel(order.cancellationReason),
      lottie: '/lottie/failedred.json',
      icon: XCircle,
      state: 'failed',
      timestamp: order.updatedAt,
    });
  }

  return steps;
}

const STATE_COLORS: Record<StepState, { color: string; bg: string }> = {
  completed: { color: '#006103', bg: 'rgba(0,97,3,0.15)' },
  current: { color: '#FF7F00', bg: 'rgba(255,127,0,0.15)' },
  pending: { color: 'rgba(255,161,102,0.5)', bg: 'rgba(117,117,117,0.08)' },
  failed: { color: '#B30000', bg: 'rgba(179,0,0,0.15)' },
};

interface OrderDetailsDialogProps {
  order: OrderModel | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestCancel: (order: OrderModel) => void;
  onRequestRate: (order: OrderModel) => void;
}

export function OrderDetailsDialog({
  order,
  open,
  onOpenChange,
  onRequestCancel,
  onRequestRate,
}: OrderDetailsDialogProps) {
  if (!order) return null;

  const steps = buildSteps(order);
  const showDeliveryPerson =
    Boolean(order.deliveryPersonId) &&
    order.status !== 'canceled' &&
    order.status !== 'delivered';
  const canCancel = canOrderBeCanceled(order);
  const canRate = canOrderBeRated(order);
  const hasRated = Boolean(order.deliveryRating || order.isRated);

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[80] bg-black/50" />
        <Drawer.Content className="fixed bottom-0 z-[90] flex max-h-[92dvh] flex-col rounded-t-[28px] bg-white shadow-[0_-5px_20px_rgba(0,0,0,0.15)] outline-none">
          <div dir="rtl" className="flex max-h-[92dvh] flex-col">
            {/* Handle Bar */}
            <div className="mx-auto mb-2 mt-3 h-[5px] w-11 shrink-0 rounded-full bg-[#757575]/25" />

            <div className="scroll-touch flex-1 overflow-y-auto px-5 pb-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <Drawer.Title className="text-[22px] font-bold text-black">
                    تفاصيل الطلب
                  </Drawer.Title>
                  <Drawer.Description className="sr-only">
                    تفاصيل وتتبع الطلب
                  </Drawer.Description>
                  <span
                    dir="ltr"
                    className="mt-1.5 inline-block rounded-[8px] bg-[#FF7F00]/10 px-2.5 py-1 text-[13px] font-semibold text-[#FF7F00]"
                  >
                    #{getShortOrderId(order.id, 10)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[#FFA166]/10 text-[#757575]"
                  aria-label="إغلاق"
                >
                  <X className="h-[22px] w-[22px]" />
                </button>
              </div>

              {/* Professional Delivery Timeline */}
              <div className="mt-6 rounded-[20px] border-[3px] border-[#FF7F00]/50 bg-white p-4 shadow-[10px_10px_20px_rgba(255,127,0,0.04)]">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#FF7F00]/10">
                    <Timer className="h-5 w-5 text-[#FF7F00]" />
                  </div>
                  <h3 className="text-[16px] font-bold text-black">تتبع الطلب</h3>
                </div>

                <div className="flex flex-col">
                  {steps.map((step, index) => {
                    const colors = STATE_COLORS[step.state];
                    const isLast = index === steps.length - 1;
                    const nextStep = steps[index + 1];
                    const StepIcon = step.icon;
                    const connectorColor =
                      step.state === 'completed'
                        ? '#006103'
                        : step.state === 'failed' || nextStep?.state === 'failed'
                          ? 'rgba(179,0,0,0.5)'
                          : step.state === 'current'
                            ? 'rgba(255,127,0,0.4)'
                            : 'rgba(117,117,117,0.25)';
                    const isDashed = nextStep?.state === 'pending';

                    return (
                      <div key={step.status} className="flex items-stretch gap-4">
                        {/* Node + Connector */}
                        <div className="flex w-11 shrink-0 flex-col items-center">
                          <div
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                            style={{
                              backgroundColor: colors.bg,
                              border: `${step.state === 'current' ? 3 : 2}px solid ${colors.color}`,
                              boxShadow:
                                step.state === 'current'
                                  ? `0 0 12px 2px ${colors.color}4D`
                                  : 'none',
                            }}
                          >
                            {step.state === 'current' ? (
                              <LottiePlayer
                                src={step.lottie}
                                className="h-7 w-7"
                              />
                            ) : step.state === 'completed' ? (
                              <Check
                                className="h-5 w-5"
                                style={{ color: colors.color }}
                              />
                            ) : step.state === 'failed' ? (
                              <X
                                className="h-5 w-5"
                                style={{ color: colors.color }}
                              />
                            ) : (
                              <StepIcon
                                className="h-5 w-5"
                                style={{ color: colors.color }}
                              />
                            )}
                          </div>

                          {!isLast && (
                            <div
                              className="my-1 w-[3px] flex-1 min-h-[28px]"
                              style={{
                                borderRight: isDashed
                                  ? `2px dashed ${connectorColor}`
                                  : `3px solid ${connectorColor}`,
                                width: 0,
                              }}
                            />
                          )}
                        </div>

                        {/* Step Content */}
                        <div className={`min-w-0 flex-1 ${isLast ? 'pb-1' : 'pb-6'}`}>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <p
                              className="text-[15px]"
                              style={{
                                fontWeight: step.state === 'current' ? 700 : 600,
                                color:
                                  step.state === 'pending'
                                    ? 'rgba(117,117,117,0.55)'
                                    : step.state === 'failed'
                                      ? '#B30000'
                                      : '#000000',
                              }}
                            >
                              {step.title}
                            </p>
                            {step.state === 'current' && (
                              <span className="hd-dot-pulse h-2.5 w-2.5 rounded-full bg-[#FF7F00]" />
                            )}
                          </div>
                          <p
                            className="mt-1 text-[12px]"
                            style={{
                              color:
                                step.state === 'pending'
                                  ? 'rgba(117,117,117,0.45)'
                                  : '#757575',
                            }}
                          >
                            {step.description}
                          </p>
                          {step.timestamp && (
                            <div
                              className="mt-1.5 flex items-center gap-1 text-[11px] font-medium"
                              style={{ color: colors.color }}
                            >
                              <Clock className="h-3 w-3" />
                              <span>{formatTimelineDateTime(step.timestamp)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Person Card */}
              {showDeliveryPerson && (
                <div
                  className="mt-5 flex items-center gap-3.5 rounded-[18px] border-[1.5px] border-[#FF7F00]/20 p-4"
                  style={{
                    background:
                      'linear-gradient(225deg, rgba(255,127,0,0.08), rgba(255,127,0,0.03))',
                  }}
                >
                  <div className="relative h-14 w-14 shrink-0">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#FF7F00] bg-[#FF7F00]/15">
                      <User className="h-7 w-7 text-[#FF7F00]" />
                    </div>
                    <span className="absolute bottom-0.5 left-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#006103]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-[#757575]">عامل التوصيل</p>
                    <p className="text-[16px] font-bold text-black">
                      {PLACEHOLDER_DELIVERY_PERSON.name}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[12px] text-[#757575]">
                      <span className="flex items-center gap-1 font-semibold">
                        <Star className="h-4 w-4 fill-[#FFA000] text-[#FFA000]" />
                        {PLACEHOLDER_DELIVERY_PERSON.rating}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-[#757575]/40" />
                      <span>{PLACEHOLDER_DELIVERY_PERSON.totalDeliveries} توصيلة</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => platform.dialPhone(PLACEHOLDER_DELIVERY_PERSON.phone)}
                    aria-label="الاتصال بعامل التوصيل"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-[0_2px_8px_rgba(0,97,3,0.3)]"
                    style={{
                      background:
                        'linear-gradient(135deg, #006103, rgba(0,97,3,0.8))',
                    }}
                  >
                    <Phone className="h-[22px] w-[22px]" />
                  </button>
                </div>
              )}

              {/* Items Section */}
              <div className="mt-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#FF7F00]/10">
                    <ShoppingBag className="h-[18px] w-[18px] text-[#FF7F00]" />
                  </div>
                  <h3 className="text-[16px] font-bold text-black">العناصر</h3>
                  <div className="flex-1" />
                  <span className="rounded-[12px] bg-[#757575]/10 px-2.5 py-1 text-[12px] font-medium text-[#757575]">
                    {getOrderItemsCount(order)} عنصر
                  </span>
                </div>

                <div className="overflow-hidden rounded-[16px] border border-[#757575]/10 bg-[#757575]/[0.04]">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${item.itemId}_${idx}`}
                      className={`flex items-center gap-3 px-3.5 py-3.5 ${
                        idx < order.items.length - 1
                          ? 'border-b border-[#757575]/10'
                          : ''
                      }`}
                    >
                      <span
                        dir="ltr"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-[12px] font-bold text-white"
                        style={{
                          background:
                            'linear-gradient(135deg, #FF7F00, rgba(255,127,0,0.8))',
                        }}
                      >
                        {item.quantity}x
                      </span>
                      <span className="min-w-0 flex-1 text-[14px] font-medium text-black">
                        {item.itemName}
                      </span>
                      <span className="shrink-0 text-[14px] font-bold text-[#FF7F00]">
                        {Math.trunc(item.totalPrice)} دج
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Summary + HD Coins Breakdown */}
              <div
                className="mt-5 rounded-[18px] border-[1.5px] border-[#FF7F00]/15 p-[18px]"
                style={{
                  background:
                    'linear-gradient(225deg, rgba(255,127,0,0.08), rgba(255,127,0,0.03))',
                }}
              >
                <PriceRow
                  label="سعر المنتجات"
                  value={`${Math.trunc(order.productsPrice)} دج`}
                />
                <div className="mt-3">
                  <PriceRow
                    label="سعر التوصيل"
                    value={
                      order.freeDeliveryUsed
                        ? 'مجاني'
                        : `${Math.trunc(order.deliveryPrice)} دج`
                    }
                  />
                </div>
                <div
                  className="my-3.5 h-[1px]"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, rgba(255,127,0,0.3), transparent)',
                  }}
                />
                <PriceRow
                  label="الإجمالي"
                  value={`${Math.trunc(order.totalPrice)} دج`}
                  total
                />

                {order.usedCoins > 0 && (
                  <div className="mt-4 rounded-[12px] border border-[#FF7F00]/20 bg-[#FF7F00]/[0.08] p-3.5">
                    <div className="flex items-center gap-2">
                      <img
                        src="/images/H2.png"
                        alt="HD"
                        className="h-6 w-6 rounded-full border border-[#FF7F00]/50 object-cover"
                      />
                      <span className="text-[14px] font-semibold text-[#FF7F00]">
                        تفاصيل الدفع بالعملات
                      </span>
                    </div>

                    {order.coinsForProducts > 0 && (
                      <div className="mt-3 flex items-center justify-between text-[13px]">
                        <span className="text-[#757575]">عملات للمنتجات</span>
                        <div className="flex items-center gap-1.5">
                          <span className="flex items-center gap-1 rounded-[8px] bg-[#FF7F00]/15 px-2 py-0.5 font-semibold text-[#FF7F00]">
                            <img
                              src="/images/H2.png"
                              alt=""
                              className="h-4 w-4 rounded-full object-cover"
                            />
                            {order.coinsForProducts}
                          </span>
                          <span className="text-[#757575]">=</span>
                          <span className="font-semibold text-[#006103]">
                            {Math.trunc(order.usedCoinsValueDzd)} دج
                          </span>
                        </div>
                      </div>
                    )}

                    {order.freeDeliveryUsed && (
                      <div className="mt-2 flex items-center justify-between text-[13px]">
                        <span className="font-semibold text-[#006103]">
                          توصيل مجاني
                        </span>
                        <span className="flex items-center gap-1 rounded-[8px] bg-[#006103]/12 px-2 py-0.5 font-semibold text-[#006103]">
                          <img
                            src="/images/H2.png"
                            alt=""
                            className="h-4 w-4 rounded-full object-cover"
                          />
                          100
                        </span>
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between border-t border-[#FF7F00]/15 pt-2.5">
                      <span className="text-[13px] font-semibold text-black">
                        إجمالي العملات
                      </span>
                      <span className="flex items-center gap-1.5 rounded-[10px] bg-[#FF7F00]/15 px-2.5 py-1 text-[14px] font-bold text-[#FF7F00]">
                        <img
                          src="/images/H2.png"
                          alt=""
                          className="h-[18px] w-[18px] rounded-full object-cover"
                        />
                        {order.usedCoins}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between rounded-[10px] border border-[#006103]/20 bg-[#006103]/[0.08] p-3">
                      <span className="flex items-center gap-2 text-[15px] font-bold text-black">
                        <Banknote className="h-5 w-5 text-[#006103]" />
                        المطلوب نقداً
                      </span>
                      <span className="text-[18px] font-bold text-[#006103]">
                        {Math.trunc(order.cashAmountDzd)} دج
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Cancellation Info */}
              {order.status === 'canceled' && (
                <div
                  className="mt-5 flex items-start gap-3 rounded-[16px] border-[1.5px] border-[#B30000]/25 p-4"
                  style={{
                    background:
                      'linear-gradient(225deg, rgba(179,0,0,0.1), rgba(179,0,0,0.05))',
                  }}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#B30000]/15">
                    <Info className="h-5 w-5 text-[#B30000]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-[#B30000]/80">سبب الإلغاء</p>
                    <p className="mt-1 text-[15px] font-semibold text-[#B30000]">
                      {getCancellationReasonLabel(order.cancellationReason)}
                    </p>
                    {order.cancellationNote && (
                      <p className="mt-2 text-[13px] text-[#757575]">
                        {order.cancellationNote}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              {(canCancel || canRate) && (
                <div className="mt-5 flex gap-3 pb-2">
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        onRequestCancel(order);
                      }}
                      className="flex flex-1 items-center justify-center gap-2 rounded-[16px] border-[1.5px] border-[#B30000]/35 py-4 text-[14px] font-semibold text-[#B30000]"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(179,0,0,0.15), rgba(179,0,0,0.08))',
                      }}
                    >
                      <XCircle className="h-5 w-5" />
                      <span>إلغاء الطلب</span>
                    </button>
                  )}

                  {canRate && (
                    <button
                      type="button"
                      disabled={hasRated}
                      onClick={() => {
                        onOpenChange(false);
                        onRequestRate(order);
                      }}
                      className="flex flex-1 items-center justify-center gap-2 rounded-[16px] border-[1.5px] py-4 text-[14px] font-semibold"
                      style={{
                        borderColor: hasRated
                          ? 'rgba(0,97,3,0.25)'
                          : 'rgba(255,160,0,0.35)',
                        color: hasRated ? '#006103' : '#FFA000',
                        background: hasRated
                          ? 'rgba(0,97,3,0.1)'
                          : 'linear-gradient(180deg, rgba(255,160,0,0.15), rgba(255,160,0,0.08))',
                      }}
                    >
                      {hasRated ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Star className="h-5 w-5" />
                      )}
                      <span>{hasRated ? 'تم التقييم' : 'تقييم الطلب'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function PriceRow({
  label,
  value,
  total = false,
}: {
  label: string;
  value: string;
  total?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={
          total
            ? 'text-[16px] font-bold text-[#FF7F00]'
            : 'text-[14px] font-medium text-[#757575]'
        }
      >
        {label}
      </span>
      <span
        className={
          total
            ? 'text-[20px] font-bold text-[#FF7F00]'
            : 'text-[14px] font-bold text-black'
        }
      >
        {value}
      </span>
    </div>
  );
}
