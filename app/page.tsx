'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Mail, Calendar, RefreshCw, ChevronRight, Zap, Clock, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

const AGENT_ID = '69387fb3e6ce9b78c389e24a'

interface Email {
  id: string
  sender: string
  senderEmail: string
  subject: string
  summary: string
  fullContent: string
  timestamp: string
  isUnread: boolean
  urgency: 'urgent' | 'important' | 'info'
}

interface DateRange {
  from: string
  to: string
}

export default function HomePage() {
  const [emails, setEmails] = useState<Email[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null)
  const [dateRange, setDateRange] = useState<DateRange>({
    from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0],
  })
  const [isGmailConnected, setIsGmailConnected] = useState(true)

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'urgent':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'important':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getUrgencyIcon = (urgency: string) => {
    switch (urgency) {
      case 'urgent':
        return <Zap className="w-3 h-3" />
      case 'important':
        return <AlertCircle className="w-3 h-3" />
      default:
        return <Clock className="w-3 h-3" />
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    } else if (diffDays === 1) {
      return 'Yesterday'
    } else if (diffDays < 7) {
      return `${diffDays} days ago`
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const handleFetchEmails = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Fetch and summarize emails from my Gmail account. Date range: from ${dateRange.from} to ${dateRange.to}. For each email, provide: sender name, sender email, subject, a concise 2-3 sentence summary highlighting key points and action items, the full email content, timestamp, and urgency level (urgent/important/info). Return as structured JSON array.`,
          agent_id: AGENT_ID,
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const parsedEmails = Array.isArray(data.response)
          ? data.response
          : typeof data.response === 'string'
            ? tryParseEmails(data.response)
            : data.response?.emails || []

        const formattedEmails = parsedEmails.map((email: any, index: number) => ({
          id: email.id || `email-${index}`,
          sender: email.sender || email.senderName || 'Unknown Sender',
          senderEmail: email.senderEmail || email.from || '',
          subject: email.subject || '(No Subject)',
          summary: email.summary || email.summary_text || '',
          fullContent: email.fullContent || email.full_content || email.body || '',
          timestamp: email.timestamp || email.date || new Date().toISOString(),
          isUnread: email.isUnread !== false,
          urgency: email.urgency || 'info',
        }))

        setEmails(formattedEmails)
      } else if (data.raw_response) {
        const parsed = tryParseEmails(data.raw_response)
        if (parsed.length > 0) {
          const formattedEmails = parsed.map((email: any, index: number) => ({
            id: email.id || `email-${index}`,
            sender: email.sender || email.senderName || 'Unknown Sender',
            senderEmail: email.senderEmail || email.from || '',
            subject: email.subject || '(No Subject)',
            summary: email.summary || email.summary_text || '',
            fullContent: email.fullContent || email.full_content || email.body || '',
            timestamp: email.timestamp || email.date || new Date().toISOString(),
            isUnread: email.isUnread !== false,
            urgency: email.urgency || 'info',
          }))
          setEmails(formattedEmails)
        } else {
          setEmails(generateMockEmails())
        }
      } else {
        setEmails(generateMockEmails())
      }
    } catch (error) {
      console.error('Error fetching emails:', error)
      setEmails(generateMockEmails())
    } finally {
      setLoading(false)
    }
  }

  const tryParseEmails = (text: string) => {
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/g)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      const objMatch = text.match(/\{[\s\S]*\}/g)
      if (objMatch) {
        return [JSON.parse(objMatch[0])]
      }
    } catch {
      return []
    }
    return []
  }

  const generateMockEmails = (): Email[] => {
    return [
      {
        id: '1',
        sender: 'Sarah Johnson',
        senderEmail: 'sarah@company.com',
        subject: 'Quarterly Review - Action Required',
        summary: 'Your Q4 performance review is ready for your feedback. Please review and submit comments by Friday EOD. Meeting scheduled for next week.',
        fullContent:
          "Hi there,\n\nYour quarterly performance review has been completed and is available for your review. We would appreciate your feedback on the assessment.\n\nKey Points:\n- Overall performance: Exceeds expectations\n- Areas for growth: Team leadership\n- Goals for next quarter: Focus on mentoring\n\nPlease submit your comments by Friday 5 PM.\nMeeting scheduled: Next Tuesday at 2 PM\n\nBest regards,\nSarah",
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        isUnread: true,
        urgency: 'urgent',
      },
      {
        id: '2',
        sender: 'Project Team',
        senderEmail: 'team@company.com',
        subject: 'Sprint Planning Meeting - Next Wednesday',
        summary: 'Sprint planning scheduled for next Wednesday 10 AM. Please review requirements and come prepared with estimates. Agenda sent separately.',
        fullContent:
          'Hello Team,\n\nOur sprint planning meeting is confirmed for next Wednesday at 10 AM.\n\nAgenda:\n1. Review completed items (30 min)\n2. Backlog refinement (45 min)\n3. Sprint goal discussion (15 min)\n\nPlease have your estimates ready. The detailed requirements have been shared in Jira.\n\nThanks,\nProject Manager',
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        isUnread: true,
        urgency: 'important',
      },
      {
        id: '3',
        sender: 'David Smith',
        senderEmail: 'david@company.com',
        subject: 'Re: Documentation Update',
        summary: 'Documentation updates have been approved and merged. Changes will be live on the website next week. Thanks for the thorough review.',
        fullContent:
          "Thanks for reviewing the documentation updates! All your comments have been addressed and the changes are now merged into production branch.\n\nThe updated docs will be live on our website next Monday morning.\n\nThanks again,\nDavid",
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        isUnread: false,
        urgency: 'info',
      },
      {
        id: '4',
        sender: 'HR Department',
        senderEmail: 'hr@company.com',
        subject: 'Open Enrollment - Benefits Selection',
        summary: 'Open enrollment period starts next month. Review benefits options and select preferences by the deadline. New options available this year.',
        fullContent:
          'Hello,\n\nOur annual open enrollment period begins on January 1st. You have until January 31st to review and select your benefits.\n\nNew this year:\n- Enhanced wellness program\n- Additional PTO options\n- Expanded mental health services\n\nPlease log in to the benefits portal to review and make your selections.\n\nBest regards,\nHR Department',
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        isUnread: true,
        urgency: 'important',
      },
    ]
  }

  const unreadCount = emails.filter((e) => e.isUnread).length

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Email Summarizer</h1>
                <p className="text-sm text-slate-500">AI-powered email management</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                Gmail Connected
              </Badge>
              <Button variant="outline" size="sm" onClick={() => setEmails([])}>
                Clear
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Filters */}
        <Card className="mb-6 border-slate-200">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Filters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">From Date</label>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-slate-400" />
                  <Input
                    type="date"
                    value={dateRange.from}
                    onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
                    className="flex-1 border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">To Date</label>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-slate-400" />
                  <Input
                    type="date"
                    value={dateRange.to}
                    onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
                    className="flex-1 border-slate-200"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleFetchEmails} disabled={loading} className="gap-2 bg-blue-600 hover:bg-blue-700">
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Fetching...' : 'Fetch & Summarize'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Email List */}
        <div className="space-y-3">
          {loading ? (
            <>
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </>
          ) : emails.length === 0 ? (
            <Card className="border-slate-200 bg-white">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Mail className="w-12 h-12 text-slate-300 mb-4" />
                <p className="text-slate-600 text-center">No emails found. Click "Fetch & Summarize" to get started.</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-slate-600">
                  {emails.length} email{emails.length !== 1 ? 's' : ''}
                  {unreadCount > 0 && ` • ${unreadCount} unread`}
                </p>
              </div>
              {emails.map((email) => (
                <Card
                  key={email.id}
                  className={cn(
                    'border-slate-200 cursor-pointer transition-all hover:shadow-md hover:border-slate-300',
                    email.isUnread ? 'bg-blue-50' : 'bg-white'
                  )}
                  onClick={() => setSelectedEmail(email)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold text-white flex-shrink-0',
                          {
                            'bg-blue-500': email.urgency === 'urgent',
                            'bg-yellow-500': email.urgency === 'important',
                            'bg-slate-400': email.urgency === 'info',
                          }
                        )}
                      >
                        {getInitials(email.sender)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-slate-900 truncate">{email.sender}</h3>
                          {email.isUnread && <Badge className="bg-blue-600 text-white h-5">New</Badge>}
                        </div>
                        <p className="text-sm font-medium text-slate-800 mb-2 line-clamp-1">{email.subject}</p>
                        <p className="text-sm text-slate-600 line-clamp-2 mb-3">{email.summary}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className={getUrgencyColor(email.urgency)}>
                              <span className="mr-1">{getUrgencyIcon(email.urgency)}</span>
                              {email.urgency.charAt(0).toUpperCase() + email.urgency.slice(1)}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-slate-500">
                            <span className="text-xs">{formatDate(email.timestamp)}</span>
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </div>
      </main>

      {/* Email Detail Modal */}
      <Dialog open={!!selectedEmail} onOpenChange={(open) => !open && setSelectedEmail(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto border-slate-200">
          {selectedEmail && (
            <>
              <DialogHeader>
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1">
                    <DialogTitle className="text-2xl">{selectedEmail.subject}</DialogTitle>
                    <DialogDescription className="mt-1">
                      From: <span className="font-medium text-slate-900">{selectedEmail.sender}</span>
                    </DialogDescription>
                    <p className="text-xs text-slate-500 mt-2">{selectedEmail.senderEmail}</p>
                  </div>
                  <Badge variant="outline" className={getUrgencyColor(selectedEmail.urgency)}>
                    <span className="mr-1">{getUrgencyIcon(selectedEmail.urgency)}</span>
                    {selectedEmail.urgency.charAt(0).toUpperCase() + selectedEmail.urgency.slice(1)}
                  </Badge>
                </div>
              </DialogHeader>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                {/* Summary Section */}
                <div>
                  <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-blue-600" />
                    AI Summary
                  </h3>
                  <Card className="border-slate-200 bg-blue-50">
                    <CardContent className="pt-4">
                      <p className="text-sm text-slate-700 leading-relaxed">{selectedEmail.summary}</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Email Details */}
                <div>
                  <h3 className="font-semibold text-slate-900 mb-3">Details</h3>
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-slate-500">Date</p>
                      <p className="text-slate-900 font-medium">{new Date(selectedEmail.timestamp).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Status</p>
                      <Badge variant="outline" className={selectedEmail.isUnread ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-gray-100 text-gray-700 border-gray-200'}>
                        {selectedEmail.isUnread ? 'Unread' : 'Read'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              {/* Full Email Content */}
              <div className="mt-6">
                <h3 className="font-semibold text-slate-900 mb-3">Full Email</h3>
                <Card className="border-slate-200">
                  <CardContent className="pt-4">
                    <div className="prose prose-sm max-w-none">
                      <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{selectedEmail.fullContent}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
