'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  MoreHorizontal,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { FIELDS } from './forms';
import {
  ADVANCED_OFFERING_FIELD_NAMES,
  CORE_OFFERING_FIELD_NAMES,
} from './offeringCardModel';
import { formatDeliveryVariantLabel } from './presentation';
import { button } from './shared';

const CORE_FIELDS = FIELDS.offering.filter(f => CORE_OFFERING_FIELD_NAMES.includes(f.name));
const ADVANCED_FIELDS = FIELDS.offering.filter(f => ADVANCED_OFFERING_FIELD_NAMES.includes(f.name));

export default function CourseOfferingCard({
  slot,
  objectKey,
  index,
  values = {},
  status,
  isExpanded,
  isAdvancedOpen,
  isHighlighted = false,
  confirmingRemove = false,
  canDuplicate = true,
  duplicateDisabledReason = '',
  canRemove = true,
  onToggleExpand,
  onToggleAdvanced,
  onOpenAdvancedAndFocus,
  onDuplicate,
  onRequestRemove,
  onConfirmRemove,
  onCancelRemove,
  renderFields,
}) {
  const cardId = useId();
  const bodyId = `${cardId}-body`;
  const advId = `${cardId}-advanced`;
  const menuId = `${cardId}-menu`;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const menuTriggerRef = useRef(null);

  const effectiveAdvancedOpen = Boolean(isAdvancedOpen || status.hasAdvancedError);
  const accessibleName = status.courseTitle || `Course ${index + 1}`;
  const variantValue = String(values.delivery_variant_code || 'main').trim() || 'main';

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDocMouseDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const badgeCls =
    status.statusTone === 'complete'
      ? 'border-[#C9D8B8] bg-[var(--cms-active-surface)] text-[var(--cms-active-text)]'
      : status.statusTone === 'error'
        ? 'border-[var(--cms-error-border)] bg-[var(--cms-error-bg)] text-[var(--cms-error-text)]'
        : 'border-amber-300 bg-amber-50 text-amber-900';

  const cardBorderCls = isHighlighted
    ? 'border-[var(--cms-action-green)] ring-2 ring-[var(--cms-action-green)]/45 bg-[var(--cms-active-surface)]/25'
    : status.statusTone === 'error'
      ? 'border-[var(--cms-error-border)] bg-[var(--cms-surface)]'
      : isExpanded
        ? 'border-[var(--cms-border-strong)] bg-[var(--cms-surface)]'
        : 'border-[var(--cms-border)] bg-[var(--cms-surface)] hover:border-[var(--cms-border-strong)]';

  const advSummaryParts = [formatDeliveryVariantLabel(variantValue)];
  if (values.official_title?.trim()) advSummaryParts.push('Custom title');
  if (values.last_year_id) advSummaryParts.push('End year set');

  return (
    <section
      id={`offering-section-${index}`}
      data-offering-card-key={objectKey || slot}
      data-offering-slot={slot}
      aria-label={`Course ${index + 1}: ${accessibleName}`}
      className={`scroll-mt-24 rounded-xl border transition-all duration-200 shadow-[0_1px_2px_rgba(24,38,20,0.03)] ${cardBorderCls}`}
    >
      <div className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls={bodyId}
            onClick={onToggleExpand}
            className="flex min-w-0 flex-1 items-start gap-2.5 rounded-lg text-left cursor-pointer"
          >
            <span className="mt-0.5 rounded-md border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-1 text-[var(--cms-text-secondary)]">
              {isExpanded ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-[var(--cms-text-primary)] break-words">
                  {status.courseTitle}
                </h3>
                <span className="text-[11px] font-medium text-[var(--cms-text-muted)]">
                  #{index + 1}
                </span>
              </span>
              <span className="mt-0.5 block text-xs text-[var(--cms-text-secondary)] break-words">
                {status.summaryLine}
              </span>
              <span className="mt-0.5 block text-xs text-[var(--cms-text-muted)]">
                {status.feeLine}
              </span>
            </span>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-col sm:items-end">
            <span
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeCls}`}
            >
              {status.statusTone === 'complete' ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{status.statusLabel}</span>
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-label={isExpanded ? `Collapse ${accessibleName}` : `Edit ${accessibleName}`}
                className={button + ' !px-2.5 !py-1 !text-xs'}
                onClick={onToggleExpand}
              >
                {isExpanded ? 'Done' : 'Edit'}
              </button>

              <button
                type="button"
                aria-label={`Duplicate ${accessibleName}`}
                title={canDuplicate ? 'Copy shared details into a new course card' : duplicateDisabledReason}
                disabled={!canDuplicate}
                className={button + ' !px-2.5 !py-1 !text-xs'}
                onClick={onDuplicate}
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Duplicate</span>
              </button>

              <div className="relative" ref={menuRef}>
                <button
                  ref={menuTriggerRef}
                  type="button"
                  aria-label={`More actions for ${accessibleName}`}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-controls={menuOpen ? menuId : undefined}
                  className={button + ' !px-2 !py-1 !text-xs'}
                  onClick={() => setMenuOpen(open => !open)}
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    id={menuId}
                    role="menu"
                    aria-label={`Actions for ${accessibleName}`}
                    className="absolute right-0 z-20 mt-1.5 w-48 rounded-lg border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] py-1 shadow-lg"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[var(--cms-text-primary)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAdvancedAndFocus?.();
                      }}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--cms-text-secondary)]" aria-hidden="true" />
                      <span>Advanced settings</span>
                    </button>
                    {canRemove && (
                      <button
                        type="button"
                        role="menuitem"
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-rose-800 hover:bg-rose-50 cursor-pointer"
                        onClick={() => {
                          setMenuOpen(false);
                          onRequestRemove?.();
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove course</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {confirmingRemove && (
          <div
            role="alertdialog"
            aria-label={`Confirm removing ${accessibleName}`}
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2.5 text-xs text-rose-950"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="font-semibold">Remove {accessibleName} from this draft?</p>
              <p className="text-rose-900">
                Existing governed course records in the catalog remain unchanged.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-lg border border-rose-700 bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer"
                onClick={onConfirmRemove}
              >
                Confirm remove
              </button>
              <button
                type="button"
                className={button + ' !py-1.5 !px-3 !text-xs'}
                onClick={onCancelRemove}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {isExpanded && (
        <div id={bodyId} className="space-y-4 border-t border-[var(--cms-border)] px-3.5 pb-4 pt-3.5 sm:px-4">
          {status.duplicateConflict && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold">Differentiation required</p>
                <p>{status.duplicateConflict.message}</p>
              </div>
            </div>
          )}

          {renderFields(CORE_FIELDS)}

          <div className="rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-3">
            <button
              type="button"
              aria-expanded={effectiveAdvancedOpen}
              aria-controls={advId}
              onClick={onToggleAdvanced}
              className="flex w-full flex-wrap items-center justify-between gap-2 text-left text-xs font-semibold text-[var(--cms-text-secondary)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Advanced settings (delivery variant &amp; optional details)</span>
              </span>
              <span className="inline-flex items-center gap-2 font-normal text-[var(--cms-text-muted)]">
                <span>{advSummaryParts.join(' · ')}</span>
                {effectiveAdvancedOpen ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
            </button>

            {effectiveAdvancedOpen && (
              <div id={advId} className="mt-3 border-t border-[var(--cms-border)] pt-3">
                {renderFields(ADVANCED_FIELDS)}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
