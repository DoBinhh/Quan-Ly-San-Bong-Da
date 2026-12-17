import { useState } from 'react'
import { ChevronRight, Pencil, Plus, Power, Trash2, UsersRound } from 'lucide-react'
import { api, useData } from './api'
import { kindName, money, hm, types, type Pitch, type Rule, type Kind } from './domain'
import { Modal, Empty, Feedback, useAction, Fields } from './common'
import * as sample from './preview'

function PitchEditor({
  pitch,
  close,
  saved,
}: {
  pitch?: Pitch
  close: () => void
  saved: () => void
}) {
  const a = useAction()
  return (
    <Modal
      title={pitch ? 'Chỉnh sửa sân' : 'Thêm sân'}
      close={() => {
        if (!a.pending) close()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          a.run(async () => {
            await api(pitch ? '/pitches/' + pitch.id : '/pitches', pitch ? 'PUT' : 'POST', {
              name: f.get('name'),
              pitchType: f.get('pitchType'),
              description: f.get('description'),
            })
            saved()
          })
        }}
      >
        <label>
          Tên sân
          <input required name="name" minLength={2} maxLength={50} defaultValue={pitch?.name} />
        </label>
        <label>
          Loại sân
          <KindSelect value={pitch?.pitchType} />
        </label>
        <label>
          Mô tả
          <textarea name="description" maxLength={255} defaultValue={pitch?.description} />
        </label>
        {a.error && <Feedback error={a.error} />}
        <button className="primary" disabled={a.pending}>
          Lưu sân
        </button>
      </form>
    </Modal>
  )
}
function KindSelect({ value }: { value?: Kind }) {
  return (
    <select name="pitchType" defaultValue={value}>
      {types.map((t) => (
        <option key={t} value={t}>
          {kindName(t)}
        </option>
      ))}
    </select>
  )
}
export function Pitches({
  admin,
  preview,
  book,
}: {
  admin: boolean
  preview: boolean
  book: (id: number) => void
}) {
  const list = useData<Pitch[]>('pitches' + preview, async () =>
    preview ? sample.pitches : api('/pitches'),
  )
  const [id, setId] = useState(0)
  const [editing, edit] = useState(false)
  const detail = useData<Pitch>(id ? String(id) + preview : '', async () =>
    preview ? sample.detail(id) : api('/pitches/' + id),
  )
  const p = detail.data
  const a = useAction()
  function save() {
    edit(false)
    setId(0)
    list.refresh()
    detail.refresh()
  }
  function mutate(suffix: string, method: string, body?: unknown) {
    a.run(async () => {
      await api('/pitches/' + id + suffix, method, body)
      list.refresh()
      detail.refresh()
    })
  }
  const others = list.data?.filter(
    (x) =>
      x.id !== id &&
      ![...(p?.childPitches || []), ...(p?.parentPitches || [])].some((r) => r.id === x.id),
  )
  return (
    <section>
      <div className="spread title">
        <h2>Danh sách sân</h2>
        {admin && (
          <button className="primary" onClick={() => edit(true)}>
            <Plus />
            Thêm sân
          </button>
        )}
      </div>
      {!list.data ? (
        <Feedback error={list.error} retry={list.refresh} />
      ) : !list.data.length ? (
        <Empty>Chưa có sân.</Empty>
      ) : (
        <div className="cards">
          {list.data.map((x) => (
            <button
              key={x.id}
              className="card pitch"
              onClick={() => {
                a.clear()
                setId(x.id)
              }}
            >
              <div className="turf">
                <span className={'badge ' + x.status}>
                  {x.status === 'ACTIVE' ? 'Hoạt động' : 'Bảo trì'}
                </span>
              </div>
              <div className="spread">
                <h3>{x.name}</h3>
                <ChevronRight />
              </div>
              <small>
                <UsersRound />
                {kindName(x.pitchType)}
                {x.isComposite ? ' · Sân gộp' : ''}
              </small>
            </button>
          ))}
        </div>
      )}
      {editing ? (
        <PitchEditor pitch={p} close={() => edit(false)} saved={save} />
      ) : (
        !!id && (
          <Modal
            title={p?.name || 'Chi tiết sân'}
            close={() => {
              if (!a.pending) {
                setId(0)
                detail.refresh()
              }
            }}
          >
            {!p ? (
              <Feedback error={detail.error} retry={detail.refresh} />
            ) : (
              <>
                <div className="turf" />
                <p>{p.description}</p>
                <Fields
                  rows={[
                    ['Loại sân', kindName(p.pitchType)],
                    ['Trạng thái', p.status === 'ACTIVE' ? 'Hoạt động' : 'Bảo trì'],
                    ['Sân cha', p.parentPitches?.map((x) => x.name).join(', ') || '—'],
                    ['Sân con', p.childPitches?.map((x) => x.name).join(', ') || '—'],
                  ]}
                />
                {admin ? (
                  <>
                    <div className="line wrap">
                      <button className="secondary" disabled={a.pending} onClick={() => edit(true)}>
                        <Pencil />
                        Sửa sân
                      </button>
                      <button
                        className="secondary"
                        disabled={a.pending}
                        onClick={() => {
                          if (window.confirm('Đổi trạng thái ' + p.name + '?'))
                            mutate('/status', 'PATCH', {
                              status: p.status === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE',
                            })
                        }}
                      >
                        <Power />
                        {p.status === 'ACTIVE' ? 'Bảo trì' : 'Mở lại sân'}
                      </button>
                    </div>
                    <h3>Liên kết sân con</h3>
                    {p.childPitches?.map((c) => (
                      <div className="spread" key={c.id}>
                        {c.name}
                        <button
                          className="danger"
                          disabled={a.pending}
                          onClick={() => {
                            if (window.confirm('Gỡ liên kết với ' + c.name + '?'))
                              mutate('/children/' + c.id, 'DELETE')
                          }}
                        >
                          Gỡ liên kết
                        </button>
                      </div>
                    ))}
                    {!!others?.length && (
                      <form
                        className="line"
                        onSubmit={(e) => {
                          e.preventDefault()
                          mutate('/children', 'POST', {
                            childPitchIds: [Number(new FormData(e.currentTarget).get('child'))],
                          })
                        }}
                      >
                        <select aria-label="Sân con" name="child">
                          {others.map((c) => (
                            <option value={c.id} key={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <button className="primary" disabled={a.pending}>
                          Gắn sân
                        </button>
                      </form>
                    )}
                    {a.error && <Feedback error={a.error} />}
                  </>
                ) : (
                  <button
                    className="primary wide"
                    disabled={p.status !== 'ACTIVE'}
                    onClick={() => book(p.id)}
                  >
                    Xem lịch sân
                  </button>
                )}
              </>
            )}
          </Modal>
        )
      )}
    </section>
  )
}
export function Rates({ admin, preview }: { admin: boolean; preview: boolean }) {
  const list = useData<Rule[]>('rules' + preview, async () =>
    preview ? sample.rules : api('/pricing-rules'),
  )
  const [type, setType] = useState<Kind>('PITCH_5')
  const [editing, edit] = useState<Rule | null | undefined>(undefined)
  const a = useAction()
  function save() {
    edit(undefined)
    list.refresh()
  }
  return (
    <section>
      <div className="spread title">
        <h2>Bảng giá sân</h2>
        {admin && (
          <button
            className="primary"
            onClick={() => {
              a.clear()
              edit(null)
            }}
          >
            <Plus />
            Thêm giá
          </button>
        )}
      </div>
      <div className="line wrap">
        {types.map((t) => (
          <button
            key={t}
            className={t === type ? 'primary' : 'secondary'}
            onClick={() => setType(t)}
          >
            {kindName(t)}
          </button>
        ))}
      </div>
      {a.error && editing === undefined && <Feedback error={a.error} />}
      {!list.data ? (
        <Feedback error={list.error} retry={list.refresh} />
      ) : (
        <div className="cards prices">
          {['WEEKDAY', 'WEEKEND'].map((d) => {
            const rules = list.data!.filter((r) => r.pitchType === type && r.dayType === d)
            return (
              <section className="card" key={d}>
                <h3>{d === 'WEEKDAY' ? 'Thứ 2 – Thứ 6' : 'Thứ 7 & Chủ nhật'}</h3>
                {!rules.length ? (
                  <Empty>Chưa có khung giá.</Empty>
                ) : (
                  rules.map((r) => (
                    <div key={r.id} className="row wrap">
                      <span>
                        {hm(r.startTime)} – {hm(r.endTime)}
                      </span>
                      <b>{money(r.pricePerHour)}/giờ</b>
                      {admin && (
                        <div className="line compact">
                          <button
                            className="icon"
                            onClick={() => {
                              a.clear()
                              edit(r)
                            }}
                            aria-label="Sửa giá"
                          >
                            <Pencil />
                          </button>
                          <button
                            className="icon danger"
                            disabled={a.pending}
                            aria-label="Xóa giá"
                            onClick={() => {
                              if (
                                window.confirm(
                                  'Xóa khung giá ' + hm(r.startTime) + ' – ' + hm(r.endTime) + '?',
                                )
                              )
                                a.run(async () => {
                                  await api('/pricing-rules/' + r.id, 'DELETE')
                                  save()
                                })
                            }}
                          >
                            <Trash2 />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </section>
            )
          })}
        </div>
      )}
      {admin && editing !== undefined && (
        <Modal
          title={editing ? 'Sửa khung giá' : 'Thêm khung giá'}
          close={() => {
            if (!a.pending) {
              a.clear()
              edit(undefined)
            }
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              a.run(async () => {
                await api(
                  editing ? '/pricing-rules/' + editing.id : '/pricing-rules',
                  editing ? 'PUT' : 'POST',
                  {
                    pitchType: f.get('pitchType'),
                    dayType: f.get('dayType'),
                    startTime: f.get('startTime') + ':00',
                    endTime: f.get('endTime') + ':00',
                    pricePerHour: Number(f.get('pricePerHour')),
                  },
                )
                setType(f.get('pitchType') as Kind)
                save()
              })
            }}
          >
            <label>
              Loại sân
              <KindSelect value={editing?.pitchType || type} />
            </label>
            <label>
              Loại ngày
              <select name="dayType" defaultValue={editing?.dayType}>
                <option value="WEEKDAY">Ngày thường</option>
                <option value="WEEKEND">Cuối tuần</option>
              </select>
            </label>
            <div className="line">
              <label>
                Từ
                <input
                  type="time"
                  name="startTime"
                  min="05:00"
                  max="23:00"
                  required
                  defaultValue={(editing && hm(editing.startTime)) || ''}
                />
              </label>
              <label>
                Đến
                <input
                  type="time"
                  name="endTime"
                  min="05:00"
                  max="23:00"
                  required
                  defaultValue={(editing && hm(editing.endTime)) || ''}
                />
              </label>
            </div>
            <label>
              Đơn giá mỗi giờ (đồng)
              <input
                name="pricePerHour"
                type="number"
                required
                min="1000"
                defaultValue={editing?.pricePerHour}
              />
            </label>
            {a.error && <Feedback error={a.error} />}
            <button className="primary" disabled={a.pending}>
              Lưu khung giá
            </button>
          </form>
        </Modal>
      )}
    </section>
  )
}
